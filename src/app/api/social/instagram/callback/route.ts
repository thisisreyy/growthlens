import { withApi, json } from "@/lib/api";
import { errorBody } from "@/lib/errors";
import { isFlagEnabled } from "@/lib/flags";
import { NextResponse } from "next/server";

/**
 * OAuth callback placeholder for the future Instagram integration.
 * When ENABLE_INSTAGRAM_OAUTH is turned on, this route will validate
 * `state`, exchange `code` via the InstagramProvider, encrypt the tokens
 * (lib/crypto) into SocialConnection and enqueue an instagram/sync job.
 */
export const GET = withApi("/api/social/instagram/callback", async (req, ctx) => {
  const enabled = await isFlagEnabled("ENABLE_INSTAGRAM_OAUTH");
  if (!enabled) {
    return NextResponse.json(
      errorBody("VALIDATION_ERROR", "Instagram connection is not available yet.", ctx.requestId),
      { status: 501 },
    );
  }
  return json({ message: "Instagram OAuth callback placeholder." }, 501);
});
