import { PostHog } from "posthog-node";
import { env, isPosthogConfigured } from "./env";
import { logger } from "./logger";

/**
 * Server-side product analytics. Every event name used by the app lives in
 * AnalyticsEvent so the taxonomy stays consistent. No-ops when PostHog is
 * not configured.
 */

export type AnalyticsEvent =
  | "signed_up"
  | "creator_profile_created"
  | "metrics_added"
  | "goal_created"
  | "audit_queued"
  | "audit_completed"
  | "audit_failed"
  | "pdf_downloaded"
  | "studio_asset_generated"
  | "checkout_started"
  | "checkout_completed"
  | "subscription_started";

let posthog: PostHog | null = null;

function getClient(): PostHog | null {
  if (!isPosthogConfigured()) return null;
  posthog ??= new PostHog(env.posthogKey!, { host: env.posthogHost, flushAt: 1, flushInterval: 0 });
  return posthog;
}

export function trackEvent(
  userId: string,
  event: AnalyticsEvent,
  properties: Record<string, unknown> = {},
): void {
  const client = getClient();
  if (!client) return;
  try {
    client.capture({ distinctId: userId, event, properties });
  } catch (e) {
    logger.warn("Analytics capture failed", { event, error: String(e) });
  }
}

export async function flushAnalytics(): Promise<void> {
  const client = getClient();
  if (!client) return;
  await client.flush().catch(() => undefined);
}
