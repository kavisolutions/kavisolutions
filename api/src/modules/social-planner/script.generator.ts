import { ConflictException, Injectable } from '@nestjs/common';
import { z } from 'zod';
import { plannerEnv } from './planner.env';

export const SCENE_TYPES = ['hook', 'problem', 'mechanism', 'client_server', 'rules', 'cta'] as const;
const LEGACY_SCENE_TYPES = ['expired', 'lifetime'] as const;
const ALL_SCENE_TYPES = [...SCENE_TYPES, ...LEGACY_SCENE_TYPES] as const;

const sceneSchema = z.object({
  type: z.enum(ALL_SCENE_TYPES),
  narration: z.string().min(10).max(400),
  screen: z.array(z.string().min(1).max(80)).max(3).optional(),
  requests: z.array(z.string().min(2).max(40)).max(6).optional(),
  points: z.array(z.string().min(2).max(90)).max(4).optional(),
});

export const scriptSchema = z
  .object({
    title: z.string().min(2).max(140),
    scenes: z.array(sceneSchema).length(SCENE_TYPES.length),
  })
  .refine((value) => new Set(value.scenes.map((scene) => scene.type)).size === value.scenes.length, {
    message: 'scene types must be unique',
  })
  .refine((value) => value.scenes[0]?.type === 'hook', { message: 'first scene must be hook' })
  .refine((value) => value.scenes[value.scenes.length - 1]?.type === 'cta', {
    message: 'last scene must be cta',
  })
  .refine(
    (value) => {
      const words = value.scenes.reduce((sum, scene) => sum + scene.narration.split(/\s+/).length, 0);
      return words >= 60 && words <= 240;
    },
    { message: 'total narration must be between 60 and 240 words' },
  );

export type VideoScript = z.infer<typeof scriptSchema>;

export interface ScriptInput {
  title: string;
  day?: number;
  totalDays?: number;
  topic?: string;
  audience?: string;
  language?: string;
  notes?: string;
}

const SYSTEM = `You write 9:16 short video scripts for a developer education channel.
Voice: calm, concrete, technical. Short sentences. No hype, no emojis, no engagement bait.
Never invent statistics, benchmarks or credentials.
Return strict JSON only. No markdown, no code fences, no commentary.`;

function buildPrompt(input: ScriptInput): string {
  const context = [
    `Title: ${input.title}`,
    input.topic ? `Series topic: ${input.topic}` : null,
    input.day ? `Day: ${input.day}${input.totalDays ? ` of ${input.totalDays}` : ''}` : null,
    input.audience ? `Audience: ${input.audience}` : null,
    input.language ? `Language: ${input.language}` : null,
    input.notes ? `Notes: ${input.notes}` : null,
  ]
    .filter(Boolean)
    .join('\n');

  return `${context}

Return JSON with exactly this shape:
{
  "title": string,
  "scenes": [
    { "type": "hook", "narration": string, "screen": [string, string] },
    { "type": "problem", "narration": string, "screen": [string] },
    { "type": "mechanism", "narration": string, "screen": [string, string] },
    { "type": "client_server", "narration": string, "requests": [string, string, string, string] },
    { "type": "rules", "narration": string, "points": [string, string, string] },
    { "type": "cta", "narration": string, "screen": [string, string] }
  ]
}

Rules:
- Exactly 6 scenes, in that order. hook, problem, mechanism, client_server, rules, cta.
- Total narration 130-180 words. Explain like the viewer is new to the topic.
- Define every term the first time it appears, then give one concrete example.
- "requests" are short HTTP labels, for example "POST /login" or "GET /me".
- "screen" entries are 2-6 word labels shown on screen.
- "points" are 3 short rules, max 12 words each.
- "screen" labels stay short; depth belongs in narration.
- Last scene asks the next question in the series, no hashtags.`;
}

function extractJson(raw: string): unknown {
  const trimmed = raw.trim().replace(/^```(?:json)?/i, '').replace(/```$/i, '').trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const start = trimmed.indexOf('{');
    const end = trimmed.lastIndexOf('}');
    if (start === -1 || end <= start) throw new Error('no JSON object in model output');
    return JSON.parse(trimmed.slice(start, end + 1));
  }
}

function extractText(payload: unknown): string {
  if (!payload || typeof payload !== 'object') throw new Error('empty model response');
  const result = (payload as { result?: unknown }).result;
  if (typeof result === 'string') return result;
  if (result && typeof result === 'object') {
    const record = result as Record<string, unknown>;
    if (typeof record.response === 'string') return record.response;
    if (record.response && typeof record.response === 'object') {
      return JSON.stringify(record.response);
    }
    const choices = record.choices;
    if (Array.isArray(choices) && choices.length > 0) {
      const message = (choices[0] as { message?: { content?: unknown } }).message;
      if (typeof message?.content === 'string') return message.content;
    }
  }
  throw new Error('unrecognised model response shape');
}

@Injectable()
export class ScriptGenerator {
  get model(): string {
    return plannerEnv.SCRIPT_MODEL;
  }

  private get configured(): boolean {
    return Boolean(plannerEnv.CLOUDFLARE_ACCOUNT_ID && plannerEnv.CLOUDFLARE_API_TOKEN);
  }

  private get primaryConfigured(): boolean {
    return Boolean(plannerEnv.SCRIPT_PRIMARY_URL && plannerEnv.SCRIPT_PRIMARY_KEY);
  }

  private async callPrimary(prompt: string): Promise<string> {
    const url = plannerEnv.SCRIPT_PRIMARY_URL!.replace(/\/$/, '') + '/chat/completions';
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${plannerEnv.SCRIPT_PRIMARY_KEY}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model: plannerEnv.SCRIPT_PRIMARY_MODEL,
        messages: [
          { role: 'system', content: SYSTEM },
          { role: 'user', content: prompt },
        ],
        temperature: 0.2,
        max_tokens: 1600,
      }),
      signal: AbortSignal.timeout(plannerEnv.SCRIPT_TIMEOUT_MS),
    });
    if (!response.ok) {
      throw new ConflictException(`Primary script model failed: HTTP ${response.status}`);
    }
    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const text = data.choices?.[0]?.message?.content;
    if (!text) throw new ConflictException('Primary script model returned no content');
    return text;
  }

  async generate(input: ScriptInput): Promise<VideoScript> {
    if (!this.configured) {
      throw new ConflictException(
        'Script generator is not configured: set CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN',
      );
    }

    const prompt = buildPrompt(input);
    if (this.primaryConfigured) {
      try {
        const primaryText = await this.callPrimary(prompt);
        const parsedPrimary = scriptSchema.safeParse(this.tryParse(primaryText));
        if (parsedPrimary.success) return parsedPrimary.data;
        console.warn('[social] primary script failed validation, falling back');
      } catch (error) {
        console.warn(
          '[social] primary script failed, falling back:',
          error instanceof Error ? error.message : error,
        );
      }
    }

    const first = await this.callWithRetry(prompt);
    const parsed = scriptSchema.safeParse(this.tryParse(first));
    if (parsed.success) return parsed.data;

    const repair = await this.callWithRetry(
      `${buildPrompt(input)}\n\nYour previous answer was rejected by the schema validator:\n${parsed.error.issues
        .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
        .join('\n')}\n\nPrevious answer:\n${first.slice(0, 3000)}\n\nReturn corrected JSON only.`,
    );
    const retried = scriptSchema.safeParse(this.tryParse(repair));
    if (retried.success) return retried.data;

    throw new ConflictException(
      `Script model returned invalid JSON: ${retried.error.issues[0]?.message ?? 'unknown'}`,
    );
  }

  private tryParse(text: string): unknown {
    try {
      return extractJson(text);
    } catch {
      return null;
    }
  }

  private async callWithRetry(prompt: string): Promise<string> {
    try {
      return await this.call(prompt);
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 1500));
      return this.call(prompt);
    }
  }

  private async call(prompt: string): Promise<string> {
    const url = `https://api.cloudflare.com/client/v4/accounts/${plannerEnv.CLOUDFLARE_ACCOUNT_ID}/ai/run/${this.model}`;
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${plannerEnv.CLOUDFLARE_API_TOKEN}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        messages: [
          { role: 'system', content: SYSTEM },
          { role: 'user', content: prompt },
        ],
        temperature: 0.4,
        max_tokens: 4000,
      }),
      signal: AbortSignal.timeout(plannerEnv.SCRIPT_TIMEOUT_MS),
    });

    const data = (await response.json().catch(() => null)) as
      | { success?: boolean; errors?: Array<{ message?: string }> }
      | null;
    if (!response.ok || !data || data.success === false) {
      const detail = data?.errors?.[0]?.message ?? `HTTP ${response.status}`;
      throw new ConflictException(`Script model call failed: ${detail}`);
    }
    return extractText(data);
  }
}
