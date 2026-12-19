import { Injectable, Logger } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { z } from "zod";

import { buildCareerQuestionSet, type CareerGeneratedQuestion } from "@/modules/career/career-question-bank";

type AiProvider = "commandcode" | "openai" | "gemini" | "groq" | "cloudflare" | "pollinations" | "template";

type ProviderConfig = {
  provider: AiProvider;
  model: string;
  timeoutMs: number;
};

export type CareerQuestionGenerationResult = {
  questions: CareerGeneratedQuestion[];
  generator: {
    provider: AiProvider;
    model: string;
    fallback: boolean;
    attempts: number;
    warning?: string;
  };
};

export type CareerQuestionCandidateContext = {
  name?: string;
  skills?: string[];
  experience?: string;
  qualification?: string;
  college?: string;
  currentCompany?: string;
  designation?: string;
  keyProjects?: string;
  certifications?: string;
  resumeName?: string;
  resumeText?: string;
};

export type CareerQuestionGenerationInput = {
  jobTitle: string;
  jobCategory?: string;
  difficulty?: string;
  jobDescription?: string;
  jobSummary?: string;
  jobExperience?: string;
  jobWorkMode?: string;
  candidate?: CareerQuestionCandidateContext;
};

type GenerationPromptInput = {
  jobTitle: string;
  jobCategory: string;
  difficulty: string;
  batchIndex: number;
  jobDescription?: string;
  jobSummary?: string;
  jobExperience?: string;
  jobWorkMode?: string;
  candidate?: CareerQuestionCandidateContext;
  avoidPrompts?: string[];
};

const BATCH_SIZE = 15;
const MCQ_COUNT = 9;
const MULTI_COUNT = 3;
const TEXT_COUNT = 2;
const CODE_COUNT = 1;

const read = (key: string, fallback = ""): string => process.env[key]?.trim() || fallback;
const readNumber = (key: string, fallback: number): number => {
  const value = Number(process.env[key]);
  return Number.isFinite(value) && value > 0 ? value : fallback;
};

const TYPE_ALIASES: Record<string, CareerGeneratedQuestion["type"]> = {
  mcq: "mcq",
  "single choice": "mcq",
  single_choice: "mcq",
  single: "mcq",
  multi: "multi",
  "multiple select": "multi",
  multiple_select: "multi",
  multiple_selects: "multi",
  multiselect: "multi",
  text: "text",
  descriptive: "text",
  subjective: "text",
  code: "code",
  coding: "code",
};

const normalizeType = (raw: unknown): CareerGeneratedQuestion["type"] | null => {
  if (typeof raw !== "string") return null;
  const key = raw.trim().toLowerCase().replace(/\s+/g, " ");
  return TYPE_ALIASES[key] ?? TYPE_ALIASES[key.replace(/[\s-]+/g, "_")] ?? null;
};

const rawQuestionSchema = z.object({
  type: z.union([z.string(), z.unknown()]),
  category: z.string().min(2).max(100),
  prompt: z.string().min(12).max(3000),
  options: z.array(z.union([z.string(), z.number()])).max(6).optional().default([]),
  answerKey: z.unknown().optional(),
  answer_key: z.unknown().optional(),
  correctAnswer: z.unknown().optional(),
  correct_answer: z.unknown().optional(),
  answer: z.unknown().optional(),
  explanation: z.string().max(2000).optional().default(""),
});

const responseSchema = z.object({
  questions: z.array(rawQuestionSchema),
});

function extractJson(raw: string): unknown {
  const trimmed = raw.trim().replace(/^```(?:json)?/i, "").replace(/```$/i, "").trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const arrayStart = trimmed.indexOf("[");
    const objectStart = trimmed.indexOf("{");
    const start =
      objectStart === -1
        ? arrayStart
        : arrayStart === -1
          ? objectStart
          : Math.min(objectStart, arrayStart);
    const end = trimmed.lastIndexOf(trimmed[start] === "[" ? "]" : "}");
    if (start === -1 || end <= start) throw new Error("no JSON object or array in model output");
    return JSON.parse(trimmed.slice(start, end + 1));
  }
}

function extractText(payload: unknown): string {
  if (!payload || typeof payload !== "object") throw new Error("empty model response");
  const record = payload as Record<string, unknown>;

  const result = record.result;
  if (typeof result === "string") return result;
  if (result && typeof result === "object") {
    const resultRecord = result as Record<string, unknown>;
    if (typeof resultRecord.response === "string") return resultRecord.response;
    if (resultRecord.response && typeof resultRecord.response === "object") {
      return JSON.stringify(resultRecord.response);
    }
    const choices = resultRecord.choices;
    if (Array.isArray(choices) && choices.length > 0) {
      const message = (choices[0] as { message?: { content?: unknown } }).message;
      if (typeof message?.content === "string") return message.content;
    }
  }

  const choices = record.choices;
  if (Array.isArray(choices) && choices.length > 0) {
    const message = (choices[0] as { message?: { content?: unknown } }).message;
    if (typeof message?.content === "string") return message.content;
  }

  const candidates = record.candidates;
  if (Array.isArray(candidates) && candidates.length > 0) {
    const parts = (candidates[0] as { content?: { parts?: Array<{ text?: string }> } }).content?.parts ?? [];
    const text = parts.map((part) => part.text ?? "").join("");
    if (text) return text;
  }

  throw new Error("unrecognised model response shape");
}

const normalizeIndex = (value: unknown): number | null => {
  if (typeof value === "number" && Number.isInteger(value) && value >= 0) return value;
  if (typeof value === "string" && /^\d+$/.test(value.trim())) return Number(value.trim());
  return null;
};

const optionIndex = (value: unknown, options: string[]): number | null => {
  const direct = normalizeIndex(value);
  if (direct !== null) return direct;
  if (typeof value === "string") {
    const trimmed = value.trim();
    const exact = options.findIndex((option) => option.trim().toLowerCase() === trimmed.toLowerCase());
    if (exact >= 0) return exact;
    const letter = /^([A-F])[.)]?$/i.exec(trimmed);
    if (letter) return letter[1].toUpperCase().charCodeAt(0) - 65;
    const prefixed = /^([A-F])[.)]\s*(.+)$/i.exec(trimmed);
    if (prefixed) {
      const index = options.findIndex((option) => option.trim().toLowerCase() === prefixed[2].trim().toLowerCase());
      if (index >= 0) return index;
    }
  }
  return null;
};

const parseMultiIndices = (value: unknown, options: string[]): number[] => {
  if (Array.isArray(value)) {
    const indices = value
      .map((item) => optionIndex(item, options))
      .filter((item): item is number => item !== null && item < options.length);
    return Array.from(new Set(indices)).sort((a, b) => a - b);
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) return parseMultiIndices(parsed, options);
    } catch {
      // fall through to comma-separated parsing
    }
    const parts = trimmed
      .split(/[,;|]/)
      .map((part) => part.trim())
      .filter(Boolean);
    if (parts.length > 1) return parseMultiIndices(parts, options);
    const single = optionIndex(trimmed, options);
    return single === null ? [] : [single];
  }
  const single = optionIndex(value, options);
  return single === null ? [] : [single];
};

const rawAnswer = (question: z.infer<typeof rawQuestionSchema>): unknown =>
  question.answerKey ??
  question.answer_key ??
  question.correctAnswer ??
  question.correct_answer ??
  question.answer;

function normalizeQuestion(raw: z.infer<typeof rawQuestionSchema>, index: number): CareerGeneratedQuestion {
  const type = normalizeType(raw.type);
  if (!type) throw new Error(`Question ${index + 1}: unknown type ${String(raw.type)}`);

  const category = raw.category.trim().slice(0, 100);
  const prompt = raw.prompt.trim();
  const explanation = raw.explanation.trim() || "Reviewed against the role blueprint.";
  const options = raw.options.map((option) => String(option).trim()).filter(Boolean);

  if (type === "mcq") {
    if (options.length < 3 || options.length > 5) {
      throw new Error(`Question ${index + 1}: single-choice question needs 3-5 options`);
    }
    const answer = optionIndex(rawAnswer(raw), options);
    if (answer === null || answer >= options.length) {
      throw new Error(`Question ${index + 1}: single-choice answerKey is not a valid option index`);
    }
    return {
      type,
      category,
      prompt,
      options,
      answerKey: String(answer),
      explanation,
      marks: 2,
      status: "approved",
    };
  }

  if (type === "multi") {
    if (options.length < 3 || options.length > 6) {
      throw new Error(`Question ${index + 1}: multiple-select question needs 3-6 options`);
    }
    const answers = parseMultiIndices(rawAnswer(raw), options);
    if (answers.length < 1 || answers.length >= options.length) {
      throw new Error(`Question ${index + 1}: multiple-select answerKey must point to between 1 and ${options.length - 1} options`);
    }
    return {
      type,
      category,
      prompt,
      options,
      answerKey: JSON.stringify(answers),
      explanation,
      marks: 3,
      status: "approved",
    };
  }

  return {
    type,
    category,
    prompt,
    options: [],
    answerKey: "open",
    explanation,
    marks: type === "code" ? 11 : 6,
    status: "approved",
  };
}

async function readCommandCodeStream(response: Response): Promise<string> {
  if (!response.body) throw new Error("Command Code response had no body");
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let output = "";
  let finished = false;

  const handleLine = (line: string): void => {
    const trimmed = line.trim();
    if (!trimmed) return;
    const payload = trimmed.startsWith("data:") ? trimmed.slice(5).trim() : trimmed;
    if (!payload || payload === "[DONE]") return;
    let event: unknown;
    try {
      event = JSON.parse(payload);
    } catch {
      return;
    }
    if (!event || typeof event !== "object") return;
    const record = event as Record<string, unknown>;
    if (record.type === "text-delta" && typeof record.text === "string") {
      output += record.text;
      return;
    }
    if (record.type === "error") {
      const raw = record.error;
      let message = "Command Code stream error";
      if (typeof raw === "string" && raw) {
        message = raw;
      } else if (raw && typeof raw === "object") {
        const detail = raw as { message?: unknown };
        if (typeof detail.message === "string" && detail.message) message = detail.message;
      }
      throw new Error(message);
    }
    if (record.type === "abort") throw new Error("Command Code stream aborted");
    if (record.type === "finish") finished = true;
  };

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let newline = buffer.indexOf("\n");
      while (newline >= 0) {
        handleLine(buffer.slice(0, newline));
        buffer = buffer.slice(newline + 1);
        newline = buffer.indexOf("\n");
      }
    }
    buffer += decoder.decode();
    if (buffer.trim()) handleLine(buffer);
  } catch (error) {
    await reader.cancel().catch(() => undefined);
    throw error;
  } finally {
    reader.releaseLock();
  }

  if (!finished) throw new Error("Command Code stream ended before finish event");
  if (!output.trim()) throw new Error("Command Code returned empty text");
  return output;
}

function parseBatch(raw: string): CareerGeneratedQuestion[] {
  const parsed = extractJson(raw);
  const candidate = Array.isArray(parsed)
    ? { questions: parsed }
    : parsed && typeof parsed === "object" && Array.isArray((parsed as { questions?: unknown }).questions)
      ? parsed
      : null;
  if (!candidate) throw new Error("model output must be an object with a questions array");

  const validated = responseSchema.parse(candidate);
  const questions = validated.questions.map((question, index) => normalizeQuestion(question, index));
  if (questions.length !== BATCH_SIZE) {
    throw new Error(`expected ${BATCH_SIZE} questions, received ${questions.length}`);
  }
  const counts = {
    mcq: questions.filter((question) => question.type === "mcq").length,
    multi: questions.filter((question) => question.type === "multi").length,
    text: questions.filter((question) => question.type === "text").length,
    code: questions.filter((question) => question.type === "code").length,
  };
  if (
    counts.mcq !== MCQ_COUNT ||
    counts.multi !== MULTI_COUNT ||
    counts.text !== TEXT_COUNT ||
    counts.code !== CODE_COUNT
  ) {
    throw new Error(
      `question mix mismatch: expected ${MCQ_COUNT} mcq/${MULTI_COUNT} multi/${TEXT_COUNT} text/${CODE_COUNT} code, got ${counts.mcq}/${counts.multi}/${counts.text}/${counts.code}`,
    );
  }
  return questions;
}

@Injectable()
export class CareerQuestionAiService {
  private readonly logger = new Logger(CareerQuestionAiService.name);

  private resolveConfig(): ProviderConfig {
    const explicit = read("CAREER_AI_PROVIDER").toLowerCase();
    const timeoutMs = readNumber("CAREER_AI_TIMEOUT_MS", 75_000);

    const cloudflareConfigured = Boolean(
      read("CLOUDFLARE_ACCOUNT_ID") && (read("CLOUDFLARE_API_TOKEN") || read("CLOUDFLARE_API_KEY")),
    );
    const explicitProvider: AiProvider | null =
      explicit === "commandcode" || explicit === "command-code" || explicit === "command_code"
        ? "commandcode"
        : explicit === "openai" ||
            explicit === "gemini" ||
            explicit === "groq" ||
            explicit === "cloudflare" ||
            explicit === "pollinations"
          ? explicit
          : null;
    const pick = (): AiProvider => {
      if (explicit === "template" || explicit === "none" || read("CAREER_AI_ENABLED", "true") === "false") {
        return "template";
      }
      if (explicitProvider) return explicitProvider;
      if (read("COMMAND_CODE_API_KEY")) return "commandcode";
      if (read("OPENAI_API_KEY")) return "openai";
      if (read("GEMINI_API_KEY")) return "gemini";
      if (read("GROQ_API_KEY")) return "groq";
      if (cloudflareConfigured) return "cloudflare";
      return "pollinations";
    };

    const provider = pick();
    const configuredModel = read("CAREER_AI_MODEL");
    const models: Record<AiProvider, string> = {
      commandcode: configuredModel || read("COMMAND_CODE_MODEL", "deepseek/deepseek-v4.1-flash"),
      openai: configuredModel || read("OPENAI_MODEL", "gpt-4o-mini"),
      gemini: configuredModel || read("GEMINI_MODEL", "gemini-2.5-flash"),
      groq: configuredModel || read("GROQ_MODEL", "openai/gpt-oss-120b"),
      cloudflare:
        configuredModel ||
        read("CLOUDFLARE_TEXT_MODEL", read("SCRIPT_MODEL", "@cf/meta/llama-3.3-70b-instruct-fp8-fast")),
      pollinations: configuredModel || read("POLLINATIONS_MODEL", "openai"),
      template: "template-bank",
    };
    return { provider, model: models[provider], timeoutMs };
  }

  private systemPrompt(): string {
    return `You are a senior technical assessment author for Kavi Career, an Indian enterprise recruitment platform.
You write accurate, diverse, job-calibrated technical questions for real hiring assessments.
Rules:
- Questions must be unambiguous, self-contained, and answerable by an experienced practitioner.
- Never include the answer inside the question prompt.
- Avoid repeating the same concept, phrasing, or scenario across questions.
- Use realistic Indian and global engineering contexts; do not invent fake statistics.
- Return strict JSON only. No markdown, no code fences, no commentary.
- For mcq/multi questions provide 4 concise options with exactly one clear correct option/key (for multi, 2-3 correct options).
- answerKey must be a zero-based option index for mcq (integer or numeric string), and an array of zero-based option indices for multi.
- For text and code questions answerKey must be "open".
- explanation must justify the answer or grading rubric in 1-2 sentences.`;
  }

  private buildPrompt(input: GenerationPromptInput): string {
    const avoid = input.avoidPrompts?.length
      ? `\nAlready covered prompts (do not duplicate):\n${input.avoidPrompts
          .slice(-12)
          .map((prompt) => `- ${prompt.slice(0, 140)}`)
          .join("\n")}`
      : "";
    const jobDetails = [
      input.jobSummary?.trim() ? `Summary: ${input.jobSummary.trim().slice(0, 1200)}` : "",
      input.jobDescription?.trim() ? `Description: ${input.jobDescription.trim().slice(0, 4500)}` : "",
      input.jobExperience?.trim() ? `Experience: ${input.jobExperience.trim().slice(0, 120)}` : "",
      input.jobWorkMode?.trim() ? `Work mode: ${input.jobWorkMode.trim().slice(0, 80)}` : "",
    ]
      .filter(Boolean)
      .join("\n");
    const candidate = input.candidate;
    const candidateDetails = candidate
      ? [
          candidate.name?.trim() ? `Name: ${candidate.name.trim().slice(0, 120)}` : "",
          candidate.designation?.trim() || candidate.currentCompany?.trim()
            ? `Current role: ${[candidate.designation, candidate.currentCompany].filter(Boolean).join(" at ")}`
            : "",
          candidate.experience?.trim() ? `Experience: ${candidate.experience.trim().slice(0, 120)}` : "",
          candidate.qualification?.trim() || candidate.college?.trim()
            ? `Education: ${[candidate.qualification, candidate.college].filter(Boolean).join(" · ")}`
            : "",
          candidate.skills?.length
            ? `Skills: ${candidate.skills.slice(0, 40).join(", ").slice(0, 1400)}`
            : "",
          candidate.keyProjects?.trim()
            ? `Key projects: ${candidate.keyProjects.trim().slice(0, 1500)}`
            : "",
          candidate.certifications?.trim()
            ? `Certifications: ${candidate.certifications.trim().slice(0, 800)}`
            : "",
          candidate.resumeName?.trim() ? `Resume file: ${candidate.resumeName.trim().slice(0, 200)}` : "",
          candidate.resumeText?.trim()
            ? `Resume content:\n${candidate.resumeText.trim().slice(0, 4500)}`
            : "",
        ]
          .filter(Boolean)
          .join("\n")
      : "";
    const personalization = candidate
      ? `- Personalise the questions to BOTH the job description and this candidate's resume/profile.
- Ground most questions in the actual responsibilities and technologies in the job description.
- Probe the depth of the candidate's claimed skills, projects and resume claims; connect scenarios to their experience level.
- Stay at the requested difficulty; do not ask generic trivia unrelated to this role or candidate.`
      : `- Ground questions in the actual job description, responsibilities and technologies of this role; avoid generic trivia unrelated to the role.`;
    return `Generate batch ${input.batchIndex} of a 30-question technical assessment.
Role: ${input.jobTitle}
Job category: ${input.jobCategory}
Difficulty: ${input.difficulty}
${jobDetails ? `\nJob description / requirements:\n${jobDetails}\n` : ""}${candidateDetails ? `\nCandidate profile (resume + skills):\n${candidateDetails}\n` : ""}
This batch must contain exactly ${BATCH_SIZE} questions with this exact mix:
- ${MCQ_COUNT} single-choice (type "mcq")
- ${MULTI_COUNT} multiple-select (type "multi")
- ${TEXT_COUNT} descriptive (type "text")
- ${CODE_COUNT} coding (type "code")
Use 4 options for each mcq and multi question, with 2-3 correct indices for multi.
Use varied categories that reflect this role/JD/candidate stack (for example AI/ML & Retrieval, Backend & APIs, Data & SQL, Cloud & DevOps, Testing & Reliability, Security, or other domain areas present in the job description and candidate skills).
${personalization}
${avoid}

Return JSON with exactly this shape:
{
  "questions": [
    {
      "type": "mcq | multi | text | code",
      "category": "short category name",
      "prompt": "question text",
      "options": ["option A", "option B", "option C", "option D"],
      "answerKey": 1,
      "explanation": "why this is correct"
    }
  ]
}
For text/code questions use "options": [] and "answerKey": "open".`;
  }

  private async chat(config: ProviderConfig, system: string, user: string): Promise<string> {
    switch (config.provider) {
      case "commandcode":
        return this.commandcode(config, system, user);
      case "openai":
        return this.openai(config, system, user);
      case "gemini":
        return this.gemini(config, system, user);
      case "groq":
        return this.groq(config, system, user);
      case "cloudflare":
        return this.cloudflare(config, system, user);
      case "pollinations":
        return this.pollinations(config, system, user);
      default:
        throw new Error("template provider does not call a model");
    }
  }

  private async commandcode(config: ProviderConfig, system: string, user: string): Promise<string> {
    const apiKey = read("COMMAND_CODE_API_KEY");
    if (!apiKey) throw new Error("Command Code API key is not configured");

    const base = read("COMMAND_CODE_BASE_URL", "https://api.commandcode.ai").replace(/\/$/, "");
    const cliVersion = read("COMMAND_CODE_CLI_VERSION", "1.96.2");
    const reasoningEffort = read("COMMAND_CODE_REASONING_EFFORT", "off");
    const response = await fetch(`${base}/alpha/generate`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "User-Agent": "cli",
        "x-cli-environment": read("COMMAND_CODE_ENVIRONMENT", "production"),
        "x-command-code-version": cliVersion,
        "x-project-slug": read("COMMAND_CODE_PROJECT_SLUG", "kavi-solutions"),
        "x-taste-learning": "false",
      },
      body: JSON.stringify({
        config: {
          workingDir: process.cwd(),
          date: new Date().toISOString().slice(0, 10),
          environment: process.platform,
          structure: [],
          isGitRepo: false,
          currentBranch: "",
          mainBranch: "",
          gitStatus: "",
          recentCommits: [],
        },
        memory: null,
        taste: null,
        skills: null,
        permissionMode: "standard",
        threadId: randomUUID(),
        params: {
          model: config.model,
          messages: [{ role: "user", content: [{ type: "text", text: user }] }],
          tools: [],
          system,
          max_tokens: 8000,
          stream: true,
          temperature: 0.35,
          ...(reasoningEffort ? { reasoning_effort: reasoningEffort } : {}),
        },
      }),
      signal: AbortSignal.timeout(config.timeoutMs),
    });

    if (!response.ok) {
      const body = await response.text().catch(() => "");
      let detail = "";
      try {
        const parsed = JSON.parse(body) as { error?: { code?: string; message?: string } };
        detail = [parsed.error?.code, parsed.error?.message].filter(Boolean).join(": ");
      } catch {
        detail = body.slice(0, 200);
      }
      throw new Error(
        `Command Code request failed: HTTP ${response.status}${detail ? ` (${detail})` : ""}`,
      );
    }
    return readCommandCodeStream(response);
  }

  private async openai(config: ProviderConfig, system: string, user: string): Promise<string> {
    const base = read("OPENAI_BASE_URL", "https://api.openai.com/v1").replace(/\/$/, "");
    const response = await fetch(`${base}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${read("OPENAI_API_KEY")}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: config.model,
        temperature: 0.35,
        max_tokens: 5500,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
      }),
      signal: AbortSignal.timeout(config.timeoutMs),
    });
    if (!response.ok) throw new Error(`OpenAI request failed: HTTP ${response.status}`);
    return extractText(await response.json());
  }

  private async groq(config: ProviderConfig, system: string, user: string): Promise<string> {
    const base = read("GROQ_BASE_URL", "https://api.groq.com/openai/v1").replace(/\/$/, "");
    const response = await fetch(`${base}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${read("GROQ_API_KEY")}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: config.model,
        temperature: 0.35,
        max_tokens: 5500,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
      }),
      signal: AbortSignal.timeout(config.timeoutMs),
    });
    if (!response.ok) throw new Error(`Groq request failed: HTTP ${response.status}`);
    return extractText(await response.json());
  }

  private async gemini(config: ProviderConfig, system: string, user: string): Promise<string> {
    const base = read("GEMINI_BASE_URL", "https://generativelanguage.googleapis.com/v1beta").replace(/\/$/, "");
    const key = read("GEMINI_API_KEY");
    const response = await fetch(`${base}/models/${config.model}:generateContent?key=${encodeURIComponent(key)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: "user", parts: [{ text: user }] }],
        generationConfig: {
          temperature: 0.35,
          maxOutputTokens: 5500,
          responseMimeType: "application/json",
        },
      }),
      signal: AbortSignal.timeout(config.timeoutMs),
    });
    if (!response.ok) throw new Error(`Gemini request failed: HTTP ${response.status}`);
    return extractText(await response.json());
  }

  private async cloudflare(config: ProviderConfig, system: string, user: string): Promise<string> {
    const account = read("CLOUDFLARE_ACCOUNT_ID");
    const token = read("CLOUDFLARE_API_TOKEN") || read("CLOUDFLARE_API_KEY");
    const base = read("CLOUDFLARE_BASE_URL", "https://api.cloudflare.com/client/v4").replace(/\/$/, "");
    const response = await fetch(`${base}/accounts/${account}/ai/run/${config.model}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
        temperature: 0.35,
        max_tokens: 5500,
      }),
      signal: AbortSignal.timeout(config.timeoutMs),
    });
    const data = await response.json().catch(() => null);
    if (!response.ok || (data as { success?: boolean } | null)?.success === false) {
      throw new Error(`Cloudflare AI request failed: HTTP ${response.status}`);
    }
    return extractText(data);
  }

  private async pollinations(config: ProviderConfig, system: string, user: string): Promise<string> {
    const base = read("POLLINATIONS_TEXT_URL", "https://text.pollinations.ai").replace(/\/$/, "");
    const response = await fetch(`${base}/openai`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Referer: read("FRONTEND_URL", "http://localhost:2600"),
      },
      body: JSON.stringify({
        model: config.model,
        temperature: 0.35,
        max_tokens: 5500,
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
      }),
      signal: AbortSignal.timeout(config.timeoutMs),
    });
    if (!response.ok) throw new Error(`Pollinations request failed: HTTP ${response.status}`);
    return extractText(await response.json());
  }

  private async generateBatch(
    config: ProviderConfig,
    input: GenerationPromptInput,
  ): Promise<{ questions: CareerGeneratedQuestion[]; attempts: number }> {
    const system = this.systemPrompt();
    const basePrompt = this.buildPrompt(input);
    let prompt = basePrompt;
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= 2; attempt += 1) {
      try {
        const raw = await this.chat(config, system, prompt);
        return { questions: parseBatch(raw), attempts: attempt };
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));
        this.logger.warn(
          `Career question batch ${input.batchIndex} attempt ${attempt} failed (${config.provider}/${config.model}): ${lastError.message}`,
        );
        if (attempt === 1) {
          prompt = `${basePrompt}\n\nYour previous response was rejected by the validator: ${lastError.message}. Return corrected strict JSON only.`;
        }
      }
    }
    throw lastError ?? new Error("Question generation failed");
  }

  async generate(input: CareerQuestionGenerationInput): Promise<CareerQuestionGenerationResult> {
    const config = this.resolveConfig();
    const fallbackQuestions = () =>
      buildCareerQuestionSet(input.jobTitle, {
        skills: input.candidate?.skills,
        jobSummary: input.jobSummary,
        jobDescription: input.jobDescription,
        jobExperience: input.jobExperience,
      });
    if (config.provider === "template") {
      return {
        questions: fallbackQuestions(),
        generator: { provider: "template", model: "template-bank", fallback: false, attempts: 0 },
      };
    }

    const jobCategory = input.jobCategory || "Engineering";
    const difficulty = input.difficulty || "Senior / Principal (L6+)";
    const promptExtras = {
      jobDescription: input.jobDescription,
      jobSummary: input.jobSummary,
      jobExperience: input.jobExperience,
      jobWorkMode: input.jobWorkMode,
      candidate: input.candidate,
    };
    let attempts = 0;

    try {
      const first = await this.generateBatch(config, {
        jobTitle: input.jobTitle,
        jobCategory,
        difficulty,
        batchIndex: 1,
        ...promptExtras,
      });
      attempts += first.attempts;
      const second = await this.generateBatch(config, {
        jobTitle: input.jobTitle,
        jobCategory,
        difficulty,
        batchIndex: 2,
        avoidPrompts: first.questions.map((question) => question.prompt),
        ...promptExtras,
      });
      attempts += second.attempts;

      const questions = [...first.questions, ...second.questions];
      // Both coding problems wait for admin review; objective/text questions
      // have already passed schema validation and can be published afterwards.
      questions.forEach((question) => {
        question.status = question.type === "code" ? "pending_review" : "approved";
      });

      return {
        questions,
        generator: { provider: config.provider, model: config.model, fallback: false, attempts },
      };
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      this.logger.error(
        `Career AI generation failed with ${config.provider}/${config.model}; using template bank fallback: ${reason}`,
      );
      return {
        questions: fallbackQuestions(),
        generator: {
          provider: "template",
          model: "template-bank",
          fallback: true,
          attempts,
          warning: `AI provider ${config.provider} failed; deterministic question bank used instead.`,
        },
      };
    }
  }
}
