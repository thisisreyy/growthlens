/**
 * Structured JSON logging with request IDs.
 * Never pass tokens, passwords, raw payment payloads or full uploaded
 * screenshots to these helpers; `redact` scrubs known-sensitive keys as a
 * final backstop.
 */

type LogLevel = "debug" | "info" | "warn" | "error";

const SENSITIVE_KEYS = /token|secret|password|authorization|apikey|api_key|cookie/i;

export function redact(value: unknown, depth = 0): unknown {
  if (depth > 4 || value === null || typeof value !== "object") return value;
  if (Array.isArray(value)) return value.map((v) => redact(v, depth + 1));
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    out[k] = SENSITIVE_KEYS.test(k) ? "[REDACTED]" : redact(v, depth + 1);
  }
  return out;
}

function emit(level: LogLevel, message: string, context: Record<string, unknown> = {}) {
  const line = JSON.stringify({
    level,
    timestamp: new Date().toISOString(),
    message,
    ...(redact(context) as Record<string, unknown>),
  });
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
}

export const logger = {
  debug: (message: string, context?: Record<string, unknown>) => emit("debug", message, context),
  info: (message: string, context?: Record<string, unknown>) => emit("info", message, context),
  warn: (message: string, context?: Record<string, unknown>) => emit("warn", message, context),
  error: (message: string, context?: Record<string, unknown>) => emit("error", message, context),
};

export function newRequestId(): string {
  return `req_${crypto.randomUUID().replace(/-/g, "").slice(0, 20)}`;
}
