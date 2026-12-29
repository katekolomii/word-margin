import "server-only";

/** Skill AI task kinds — drives model choice and output token caps. */
export type AiTask = "lookup" | "tutor" | "quiz" | "writing";

const GROQ_MODEL_DEFAULT = process.env.GROQ_MODEL || "openai/gpt-oss-120b";
const GROQ_MODEL_FAST = process.env.GROQ_MODEL_FAST || "openai/gpt-oss-20b";
const ANTHROPIC_MODEL = process.env.LANGSPACE_AI_MODEL || "claude-haiku-4-5";

/** Caps include the model's hidden reasoning, not just the visible answer. */
const MAX_TOKENS: Record<AiTask, number> = {
  lookup: 512,
  tutor: 768,
  quiz: 2048,
  writing: 1500,
};

export function isAiTask(value: unknown): value is AiTask {
  return value === "lookup" || value === "tutor" || value === "quiz" || value === "writing";
}

export function maxTokensForTask(task: AiTask): number {
  return MAX_TOKENS[task];
}

export function groqModelForTask(task: AiTask): string {
  return task === "lookup" || task === "tutor" ? GROQ_MODEL_FAST : GROQ_MODEL_DEFAULT;
}

/**
 * gpt-oss models reason before answering, and that counts toward the token cap.
 * Low effort keeps answers from being cut off. Other models may reject the field.
 */
export function groqReasoningOptions(model: string): { reasoning_effort?: "low" } {
  return model.startsWith("openai/gpt-oss") ? { reasoning_effort: "low" } : {};
}

export function anthropicModelForTask(_task: AiTask): string {
  void _task;
  return ANTHROPIC_MODEL;
}

export const AI_DAILY_LIMIT = Number(process.env.AI_DAILY_LIMIT || 50);
export const TRANSCRIPT_DAILY_LIMIT = Number(process.env.TRANSCRIPT_DAILY_LIMIT || 20);
