export type CareerGeneratedQuestion = {
  type: "mcq" | "multi" | "text" | "code";
  category: string;
  prompt: string;
  options: string[];
  answerKey: string;
  explanation: string;
  marks: number;
  status: string;
};

const MCQ_CATEGORIES = [
  "System Architecture",
  "Distributed Systems & Caching",
  "Algorithms & Coding",
  "SQL & Data Modeling",
  "Security & Compliance",
  "Cloud & DevOps",
];

const MCQ_PROMPTS = [
  "Which indexing strategy minimizes tail latency for high-dimensional vector similarity search in production RAG pipelines?",
  "When enforcing workload identity federation across multi-region EKS clusters, which token exchange pattern eliminates static IAM keys?",
  "Which HTTP caching directive allows shared caches to serve stale content while revalidating in the background?",
  "In a multi-tenant PostgreSQL schema, which index ordering best supports tenant-scoped time-range queries?",
  "Which idempotency strategy prevents duplicate payment capture when clients retry a timed-out request?",
  "What is the primary purpose of a circuit breaker in a service-to-service call graph?",
  "Which consistency model does a quorum-based distributed store provide by default?",
  "Which mechanism prevents a thundering herd when a Redis cached key expires under high concurrency?",
  "For a Go HTTP service handling 50k req/s, which profiling tool identifies lock contention?",
  "Which container security setting blocks a workload from escalating to root inside the pod?",
  "Which queue pattern guarantees ordered processing within a logical partition?",
  "Which observability signal is best for detecting tail-latency regressions in a single endpoint?",
  "Which OAuth 2.0 extension is designed for service-to-service machine identity?",
  "In a data pipeline, what does exactly-once processing usually rely on?",
  "Which Kubernetes object provides stable DNS and identity for a stateful workload?",
  "Which algorithm detects whether a dependency graph contains a cycle in linear time?",
  "Which failover pattern redirects traffic after health checks mark a primary region unhealthy?",
  "Which encryption approach allows searching encrypted fields without exposing plaintext to the database operator?",
];

const MCQ_OPTIONS = [
  [
    "B-Tree primary index on serialized JSON embeddings",
    "HNSW (Hierarchical Navigable Small World) graph index",
    "Full sequential table scan with cosine distance",
  ],
  [
    "Long-lived access keys stored in Kubernetes secrets",
    "OIDC short-lived projected service account tokens via STS AssumeRoleWithWebIdentity",
    "Shared basic-auth credentials rotated weekly",
  ],
  ["Cache-Control: no-store", "Cache-Control: stale-while-revalidate", "Pragma: no-cache"],
  [
    "Composite index on (tenant_id, created_at desc)",
    "Separate single-column indexes on tenant_id and created_at",
    "Hash index on created_at",
  ],
  [
    "Generate a new key on every retry",
    "Persist a unique idempotency key and reuse the first result",
    "Disable client retries entirely",
  ],
  [
    "Increase request timeout",
    "Stop sending requests while a dependency is failing fast",
    "Encrypt outgoing traffic",
  ],
  [
    "Strong consistency for all replicas",
    "Tunable quorum consistency with read/write quorums",
    "Eventual consistency without quorum",
  ],
  [
    "Disable caching completely",
    "Request coalescing with a single-flight lock",
    "Add a second cache layer",
  ],
  ["pprof CPU and mutex profiling endpoints", "Static linter only", "Container image scanner"],
  [
    "allowPrivilegeEscalation: true",
    "Run as privileged container",
    "Set allowPrivilegeEscalation false and drop capabilities",
  ],
  [
    "Unordered broadcast queue",
    "Partition key with ordered consumer groups",
    "FIFO topic without partitions",
  ],
  [
    "High-level uptime ping",
    "Histogram with p95/p99 latency sliced by route",
    "Monthly cost report",
  ],
  ["API key header", "OAuth 2.0 client credentials grant", "Form login session cookie"],
  [
    "Idempotent sinks plus deterministic replay keys",
    "Best-effort retries only",
    "Manual deduplication after export",
  ],
  ["Deployment", "StatefulSet", "ConfigMap"],
  ["Depth-first search with three-color marking", "Bubble sort over adjacency matrix", "Random sampling"],
  [
    "Active-passive DNS failover with health checks",
    "Round-robin to both regions regardless of health",
    "Increase client timeout",
  ],
  [
    "Store plaintext in a separate column",
    "Deterministic encryption with a searchable blind index",
    "Disable database backups",
  ],
];

const MULTI_PROMPTS = [
  "Select all mechanisms that prevent duplicate examination submissions in distributed web applications:",
  "Select the mechanisms that improve tail latency for a high-throughput API:",
  "Select the signals that should trigger an on-call alert:",
  "Select the practices that harden a Kubernetes production cluster:",
  "Select the properties of an idempotent HTTP PUT operation:",
  "Select the conditions required for a safe blue-green deployment:",
];

const MULTI_OPTIONS = [
  [
    "Idempotency keys enforced at the API gateway",
    "Unique database constraint on (attempt_id, submitted_at)",
    "Client-side CSS button hiding only",
  ],
  [
    "Connection pooling and keep-alive reuse",
    "Response compression for small JSON payloads",
    "Coalescing identical in-flight requests",
  ],
  ["Error rate above SLO burn threshold", "p99 latency above budget for 5 minutes", "A single debug log line"],
  [
    "Network policies restricting pod traffic",
    "Pod security admission with restricted profile",
    "Running containers as root",
  ],
  [
    "Repeating the same request produces the same final state",
    "The response can be safely retried after a timeout",
    "Each retry increments a counter",
  ],
  [
    "Database migrations are backward compatible",
    "Health checks pass on the new version before cutover",
    "All sessions are deleted before deployment",
  ],
];

const TEXT_PROMPTS = [
  "Explain how you would design a server-controlled exam timer that restores state seamlessly after a browser refresh.",
  "Describe how you would partition a multi-tenant event pipeline to keep one noisy tenant from affecting all others.",
  "Walk through your approach to investigate a production p99 latency spike that only appears during peak hours.",
  "How would you design access control for an admin portal that supports role-based and per-user overrides?",
];

const CODE_PROMPTS = [
  "Implement a rate-limiter function allow_request(user_id, timestamp) allowing at most 5 requests per 60-second sliding window.",
  "Implement a function that merges overlapping intervals and returns the minimum number of rooms required for all meetings.",
];

export type CareerQuestionBankContext = {
  skills?: string[];
  jobSummary?: string;
  jobDescription?: string;
  jobExperience?: string;
};

export function buildCareerQuestionSet(
  jobTitle: string,
  context: CareerQuestionBankContext = {},
): CareerGeneratedQuestion[] {
  const questions: CareerGeneratedQuestion[] = [];
  const skills = (context.skills ?? [])
    .map((skill) => skill.trim())
    .filter(Boolean)
    .slice(0, 8);
  const textPrompts = [...TEXT_PROMPTS];
  if (skills.length) {
    textPrompts[0] = `Describe a production problem you solved using ${skills
      .slice(0, 3)
      .join(", ")}, including the trade-offs and how you measured the outcome.`;
    textPrompts[1] = `How would you apply ${skills
      .slice(0, 4)
      .join(", ")} to deliver the core responsibilities of the ${jobTitle} role?`;
  }

  for (let index = 0; index < 18; index += 1) {
    questions.push({
      type: "mcq",
      category: MCQ_CATEGORIES[index % MCQ_CATEGORIES.length],
      prompt: `${MCQ_PROMPTS[index]} (${jobTitle})`,
      options: MCQ_OPTIONS[index],
      answerKey: "1",
      explanation: `Option 2 is the production-grade choice for ${MCQ_CATEGORIES[index % MCQ_CATEGORIES.length]}.`,
      marks: 2,
      status: index >= 16 ? "pending_review" : "approved",
    });
  }

  for (let index = 0; index < 6; index += 1) {
    questions.push({
      type: "multi",
      category: MCQ_CATEGORIES[(index + 1) % MCQ_CATEGORIES.length],
      prompt: `${MULTI_PROMPTS[index]} (${jobTitle})`,
      options: MULTI_OPTIONS[index],
      answerKey: JSON.stringify([0, 1]),
      explanation: "Both platform-level safeguards are required; UI-only controls are not sufficient.",
      marks: 3,
      status: index === 5 ? "pending_review" : "approved",
    });
  }

  for (let index = 0; index < 4; index += 1) {
    questions.push({
      type: "text",
      category: "System Architecture",
      prompt: textPrompts[index],
      options: [],
      answerKey: "open",
      explanation: "Evaluated for correctness, trade-off awareness, and failure-mode handling.",
      marks: 6,
      status: "approved",
    });
  }

  for (let index = 0; index < 2; index += 1) {
    questions.push({
      type: "code",
      category: "Algorithms & Coding",
      prompt: CODE_PROMPTS[index],
      options: [],
      answerKey: "open",
      explanation: "Evaluated against functional correctness and edge cases.",
      marks: 11,
      status: "approved",
    });
  }

  return questions;
}
