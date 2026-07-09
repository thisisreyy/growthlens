import { NonRetriableError } from "inngest";
import { decryptSecret, encryptSecret } from "@/lib/crypto";
import { db } from "@/lib/db";
import { isFlagEnabled } from "@/lib/flags";
import { logger } from "@/lib/logger";
import {
  getInstagramProvider,
  InstagramAuthError,
  type InstagramMediaInsight,
} from "@/lib/social/instagram";
import { EVENTS, inngest } from "../client";

const REFRESH_WHEN_EXPIRING_WITHIN_DAYS = 10;
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Pulls profile stats, 28-day account insights and recent media performance
 * from the official Instagram API into a MetricsSnapshot + ContentPerformance
 * rows, so audits run off synced data exactly as they do off manual imports.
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
      const connection = await db.socialConnection.findUnique({
        where: { id: connectionId },
        include: { creatorProfile: true },
      });
      if (!connection) throw new NonRetriableError(`Social connection ${connectionId} not found.`);
      if (!connection.accessTokenEncrypted || !connection.platformAccountId) {
        throw new NonRetriableError("Connection has no stored token.");
      }

      const provider = getInstagramProvider();
      let accessToken = decryptSecret(connection.accessTokenEncrypted);

      try {
        // Rotate long-lived tokens well before their 60-day expiry.
        const expiresSoon =
          !connection.tokenExpiresAt ||
          connection.tokenExpiresAt.getTime() - Date.now() < REFRESH_WHEN_EXPIRING_WITHIN_DAYS * DAY_MS;
        if (expiresSoon) {
          const refreshed = await provider.refreshAccessToken(accessToken);
          accessToken = refreshed.accessToken;
          await db.socialConnection.update({
            where: { id: connection.id },
            data: { accessTokenEncrypted: encryptSecret(accessToken), tokenExpiresAt: refreshed.expiresAt },
          });
        }

        const [profile, insights, media] = await Promise.all([
          provider.fetchProfile(accessToken),
          provider.fetchAccountInsights(accessToken, connection.platformAccountId),
          provider.fetchRecentMedia(accessToken, connection.platformAccountId),
        ]);

        const snapshot = buildSnapshot(profile.followersCount, insights, media);
        await db.$transaction(async (tx) => {
          await tx.metricsSnapshot.create({
            data: {
              creatorProfileId: connection.creatorProfileId,
              ...snapshot,
              rawData: { source: "instagram", accountInsights: insights, igUsername: profile.username },
            },
          });
          await tx.creatorProfile.update({
            where: { id: connection.creatorProfileId },
            data: {
              currentFollowerCount: profile.followersCount ?? connection.creatorProfile.currentFollowerCount,
              displayName: connection.creatorProfile.displayName ?? profile.name,
              bio: connection.creatorProfile.bio ?? profile.biography,
            },
          });
        });

        await importMedia(connection.creatorProfileId, media);

        await db.socialConnection.update({
          where: { id: connection.id },
          data: {
            status: "CONNECTED",
            lastSyncedAt: new Date(),
            rawProfile: {
              username: profile.username,
              name: profile.name,
              followersCount: profile.followersCount,
              mediaCount: profile.mediaCount,
              profilePictureUrl: profile.profilePictureUrl,
            },
          },
        });

        logger.info("Instagram sync completed", {
          connectionId,
          igUsername: profile.username,
          mediaImported: media.length,
        });
      } catch (error) {
        if (error instanceof InstagramAuthError) {
          // Token revoked or expired: needs the user to reconnect, not a retry.
          await db.socialConnection.update({
            where: { id: connection.id },
            data: { status: "EXPIRED" },
          });
          throw new NonRetriableError(`Instagram token invalid: ${error.message}`);
        }
        await db.socialConnection.update({ where: { id: connection.id }, data: { status: "ERROR" } });
        throw error;
      }
    });

    return { skipped: false };
  },
);

/* ---------- normalisation helpers ---------- */

function average(values: number[]): number | undefined {
  const usable = values.filter((v) => Number.isFinite(v));
  if (usable.length === 0) return undefined;
  return Math.round(usable.reduce((a, b) => a + b, 0) / usable.length);
}

function isReel(m: InstagramMediaInsight): boolean {
  return m.mediaProductType === "REELS" || (m.mediaType === "VIDEO" && m.mediaProductType !== "STORY");
}

function buildSnapshot(
  followerCount: number | undefined,
  insights: Record<string, number>,
  media: InstagramMediaInsight[],
) {
  const now = Date.now();
  const recent = media.filter((m) => m.timestamp && now - Date.parse(m.timestamp) <= 28 * DAY_MS);
  const reels = media.filter(isReel);
  const posts = media.filter((m) => !isReel(m));

  return {
    followerCount: followerCount ?? null,
    accountsReached30d: insights.reach ?? null,
    accountsEngaged30d: insights.accounts_engaged ?? null,
    profileVisits30d: insights.profile_views ?? null,
    avgReelReach: average(reels.map((m) => m.reach ?? m.views ?? NaN)) ?? null,
    avgPostReach: average(posts.map((m) => m.reach ?? NaN)) ?? null,
    avgLikes: average(media.map((m) => m.likes ?? NaN)) ?? null,
    avgComments: average(media.map((m) => m.comments ?? NaN)) ?? null,
    avgSaves: average(media.map((m) => m.saves ?? NaN)) ?? null,
    avgShares: average(media.map((m) => m.shares ?? NaN)) ?? null,
    postsPerWeek: recent.length ? Math.round((recent.length / 4) * 10) / 10 : null,
    reelsPerWeek: recent.length ? Math.round((recent.filter(isReel).length / 4) * 10) / 10 : null,
    carouselsPerWeek: recent.length
      ? Math.round((recent.filter((m) => m.mediaType === "CAROUSEL_ALBUM").length / 4) * 10) / 10
      : null,
  };
}

function toContentType(m: InstagramMediaInsight): "REEL" | "CAROUSEL" | "STATIC_POST" {
  if (isReel(m)) return "REEL";
  if (m.mediaType === "CAROUSEL_ALBUM") return "CAROUSEL";
  return "STATIC_POST";
}

/** Upserts synced media (deduped by Instagram media ID) and re-buckets top/bottom performers. */
async function importMedia(creatorProfileId: string, media: InstagramMediaInsight[]) {
  const existing = await db.contentPerformance.findMany({
    where: { creatorProfileId },
    select: { id: true, rawData: true },
  });
  const byMediaId = new Map<string, string>();
  for (const row of existing) {
    const mediaId = (row.rawData as { mediaId?: string } | null)?.mediaId;
    if (mediaId) byMediaId.set(mediaId, row.id);
  }

  for (const m of media) {
    const data = {
      contentType: toContentType(m),
      postedAt: m.timestamp ? new Date(m.timestamp) : undefined,
      caption: m.caption?.slice(0, 2000),
      permalink: m.permalink,
      reach: m.reach ?? m.views,
      likes: m.likes,
      comments: m.comments,
      saves: m.saves,
      shares: m.shares,
      rawData: { source: "instagram", mediaId: m.mediaId, mediaProductType: m.mediaProductType },
    };
    const existingId = byMediaId.get(m.mediaId);
    if (existingId) {
      await db.contentPerformance.update({ where: { id: existingId }, data });
    } else {
      await db.contentPerformance.create({ data: { creatorProfileId, ...data } });
    }
  }

  // Re-bucket top/bottom performers among synced rows that have reach data.
  const synced = await db.contentPerformance.findMany({
    where: { creatorProfileId, reach: { not: null }, rawData: { path: ["source"], equals: "instagram" } },
    orderBy: { reach: "desc" },
    select: { id: true },
  });
  if (synced.length >= 4) {
    const top = synced.slice(0, 5).map((r) => r.id);
    const bottom = synced.slice(-5).map((r) => r.id).filter((id) => !top.includes(id));
    await db.$transaction([
      db.contentPerformance.updateMany({
        where: { creatorProfileId, rawData: { path: ["source"], equals: "instagram" } },
        data: { isTopPerformer: false, isBottomPerformer: false },
      }),
      db.contentPerformance.updateMany({ where: { id: { in: top } }, data: { isTopPerformer: true } }),
      db.contentPerformance.updateMany({ where: { id: { in: bottom } }, data: { isBottomPerformer: true } }),
    ]);
  }
}
