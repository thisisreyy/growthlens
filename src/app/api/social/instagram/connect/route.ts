import { NextResponse } from "next/server";
import { withApi } from "@/lib/api";
import { requireUser, requireOwnedProfile } from "@/lib/authz";
import { ApiError } from "@/lib/errors";
import { isFlagEnabled } from "@/lib/flags";
import { logger } from "@/lib/logger";
import { enforceRateLimit } from "@/lib/rate-limit";
import { createOauthState, getInstagramProvider, isInstagramConfigured } from "@/lib/social/instagram";

/**
 * Starts the Instagram OAuth flow: verifies session + profile ownership,
 * then redirects the browser to Instagram's authorization screen with an
 * HMAC-signed state so the callback can't be forged onto another account.
 */
export const GET = withApi("/api/social/instagram/connect", async (req, ctx) => {
  const enabled = await isFlagEnabled("ENABLE_INSTAGRAM_OAUTH");
  if (!enabled) {
    throw new ApiError("VALIDATION_ERROR", "Instagram connection is not available yet.", { status: 501 });
  }
  if (!isInstagramConfigured()) {
    throw new ApiError("VALIDATION_ERROR", "Instagram connection is not configured on this server.", { status: 503 });
  }

  const user = await requireUser();
  await enforceRateLimit("mutationGeneral", user.id);

  const profileId = new URL(req.url).searchParams.get("profileId");
  if (!profileId) throw new ApiError("VALIDATION_ERROR", "profileId query parameter is required.");
  await requireOwnedProfile(profileId, user.id);

  const state = createOauthState(user.id, profileId);
  const url = getInstagramProvider().getAuthorizationUrl(state);
  logger.info("Instagram OAuth started", { requestId: ctx.requestId, userId: user.id, profileId });
  return NextResponse.redirect(url, 302);
});
