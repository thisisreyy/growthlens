import { db } from "@/lib/db";
import { isFlagEnabled } from "@/lib/flags";
import { logger } from "@/lib/logger";
import { EVENTS, inngest } from "../client";

/**
 * Stub for the future Instagram Graph API sync (build brief §20).
 * Ships disabled behind ENABLE_INSTAGRAM_OAUTH; the job shape exists so
 * enabling the integration is additive, not structural.
 */
export const instagramSync = inngest.createFunction(
  { id: "instagram-sync", retries: 1, triggers: [{ event: EVENTS.instagramSync }] },
  async ({ event, step }) => {
    const connectionId = event.data.connectionId as string;

    const enabled = await step.run("check-flag", () => isFlagEnabled("ENABLE_INSTAGRAM_OAUTH"));
    if (!enabled) {
      logger.info("Instagram sync skipped: feature flag disabled", { connectionId });
      return { skipped: true };
    }

    await step.run("sync", async () => {
      const connection = await db.socialConnection.findUnique({ where: { id: connectionId } });
      if (!connection) throw new Error(`Social connection ${connectionId} not found.`);
      // Future implementation: decrypt token, fetch media + insights from the
      // Graph API via the InstagramProvider, normalise into MetricsSnapshot
      // and ContentPerformance rows, then update lastSyncedAt.
      logger.info("Instagram sync is not implemented yet", { connectionId });
    });

    return { skipped: false };
  },
);
