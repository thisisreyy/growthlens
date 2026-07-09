import { NextResponse } from "next/server";
import { withApi } from "@/lib/api";
import { auth } from "@/lib/auth";
import { encryptSecret } from "@/lib/crypto";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { isFlagEnabled } from "@/lib/flags";
import { logger } from "@/lib/logger";
import { getInstagramProvider, verifyOauthState } from "@/lib/social/instagram";
import { EVENTS, inngest } from "@/inngest/client";

/**
 * Instagram OAuth callback. This is a browser redirect target, so outcomes
 * are communicated by redirecting back into the dashboard with a query
 * parameter rather than returning JSON.
 */
export const GET = withApi("/api/social/instagram/callback", async (req, ctx) => {
  const url = new URL(req.url);
  const back = (path: string, param: string) =>
    NextResponse.redirect(`${env.appUrl}${path}?instagram=${param}`, 302);

  const enabled = await isFlagEnabled("ENABLE_INSTAGRAM_OAUTH");
  if (!enabled) return back("/dashboard", "unavailable");

  const state = url.searchParams.get("state");
  let profilePath = "/dashboard";
  let statePayload: { userId: string; profileId: string } | null = null;
  try {
    if (state) {
      statePayload = verifyOauthState(state);
      profilePath = `/dashboard/creators/${statePayload.profileId}/metrics`;
    }
  } catch {
    return back("/dashboard", "invalid_state");
  }

  // User pressed cancel on Instagram's consent screen.
  if (url.searchParams.get("error")) return back(profilePath, "denied");

  const code = url.searchParams.get("code");
  if (!code || !statePayload) return back(profilePath, "invalid_state");

  // The callback must arrive in the same logged-in browser session that
  // started the flow; the signed state alone is not enough.
  const session = await auth();
  if (!session?.user) return back("/login", "session_expired");
  if (session.user.id !== statePayload.userId) return back(profilePath, "wrong_account");

  const profile = await db.creatorProfile.findFirst({
    where: { id: statePayload.profileId, userId: statePayload.userId },
  });
  if (!profile) return back("/dashboard", "invalid_state");

  try {
    const provider = getInstagramProvider();
    const tokens = await provider.exchangeCodeForTokens(code);
    const igProfile = await provider.fetchProfile(tokens.accessToken);
    const encrypted = encryptSecret(tokens.accessToken);

    // One Instagram connection per creator profile; reconnecting replaces it,
    // and an IG account previously linked elsewhere moves to this profile.
    const connection = await db.$transaction(async (tx) => {
      await tx.socialConnection.deleteMany({
        where: {
          OR: [
            { creatorProfileId: profile.id, platform: "INSTAGRAM" },
            { platform: "INSTAGRAM", platformAccountId: tokens.platformAccountId },
          ],
        },
      });
      return tx.socialConnection.create({
        data: {
          creatorProfileId: profile.id,
          platform: "INSTAGRAM",
          platformAccountId: tokens.platformAccountId,
          accessTokenEncrypted: encrypted,
          tokenExpiresAt: tokens.expiresAt,
          scopes: tokens.scopes,
          status: "SYNCING",
          rawProfile: {
            username: igProfile.username,
            name: igProfile.name,
            followersCount: igProfile.followersCount,
            mediaCount: igProfile.mediaCount,
            profilePictureUrl: igProfile.profilePictureUrl,
          },
        },
      });
    });

    await inngest.send({ name: EVENTS.instagramSync, data: { connectionId: connection.id } });

    logger.info("Instagram connected", {
      requestId: ctx.requestId,
      userId: session.user.id,
      profileId: profile.id,
      igUsername: igProfile.username,
    });
    return back(profilePath, "connected");
  } catch (error) {
    logger.error("Instagram OAuth callback failed", {
      requestId: ctx.requestId,
      userId: session.user.id,
      error: error instanceof Error ? error.message : String(error),
    });
    return back(profilePath, "error");
  }
});
