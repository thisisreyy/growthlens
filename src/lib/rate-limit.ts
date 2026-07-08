import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { env, isUpstashConfigured } from "./env";
import { ApiError } from "./errors";
import { logger } from "./logger";

/**
 * Rate limiting backed by Upstash Redis when configured, with an in-memory
 * fixed-window fallback for local development (per-instance only — configure
 * Upstash in production).
 */

export type RateLimitRule = { limit: number; windowSeconds: number };

export const RATE_LIMITS = {
  auditFree: { limit: 1, windowSeconds: 24 * 60 * 60 },
  auditPaid: { limit: 5, windowSeconds: 24 * 60 * 60 },
  studioFree: { limit: 5, windowSeconds: 24 * 60 * 60 },
  studioPaid: { limit: 50, windowSeconds: 24 * 60 * 60 },
  filePresign: { limit: 20, windowSeconds: 60 * 60 },
  checkout: { limit: 10, windowSeconds: 60 * 60 },
  authRegister: { limit: 10, windowSeconds: 60 * 60 },
  mutationGeneral: { limit: 120, windowSeconds: 60 * 60 },
} satisfies Record<string, RateLimitRule>;

let redis: Redis | null = null;
function getRedis(): Redis | null {
  if (!isUpstashConfigured()) return null;
  redis ??= new Redis({ url: env.upstashRedisUrl!, token: env.upstashRedisToken! });
  return redis;
}

const upstashLimiters = new Map<string, Ratelimit>();
const memoryBuckets = new Map<string, { count: number; resetAt: number }>();

async function consume(name: string, rule: RateLimitRule, identifier: string): Promise<boolean> {
  const client = getRedis();
  if (client) {
    const cacheKey = `${name}:${rule.limit}:${rule.windowSeconds}`;
    let limiter = upstashLimiters.get(cacheKey);
    if (!limiter) {
      limiter = new Ratelimit({
        redis: client,
        limiter: Ratelimit.slidingWindow(rule.limit, `${rule.windowSeconds} s`),
        prefix: `growthlens:rl:${name}`,
      });
      upstashLimiters.set(cacheKey, limiter);
    }
    const { success } = await limiter.limit(identifier);
    return success;
  }

  // In-memory fallback (dev only).
  const key = `${name}:${identifier}`;
  const nowMs = Date.now();
  const bucket = memoryBuckets.get(key);
  if (!bucket || bucket.resetAt <= nowMs) {
    memoryBuckets.set(key, { count: 1, resetAt: nowMs + rule.windowSeconds * 1000 });
    return true;
  }
  bucket.count += 1;
  return bucket.count <= rule.limit;
}

/** Throws RATE_LIMITED when the identifier exceeds the rule. */
export async function enforceRateLimit(
  name: keyof typeof RATE_LIMITS | string,
  identifier: string,
  rule?: RateLimitRule,
): Promise<void> {
  const resolved = rule ?? RATE_LIMITS[name as keyof typeof RATE_LIMITS];
  if (!resolved) throw new Error(`Unknown rate limit rule: ${name}`);
  const ok = await consume(String(name), resolved, identifier);
  if (!ok) {
    logger.warn("Rate limit exceeded", { rule: name, identifier });
    throw new ApiError(
      "RATE_LIMITED",
      "You have reached your usage limit. Try again later or upgrade.",
    );
  }
}
