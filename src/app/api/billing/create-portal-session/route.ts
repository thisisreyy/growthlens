import { withApi, json } from "@/lib/api";
import { requireUser } from "@/lib/authz";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { ApiError } from "@/lib/errors";
import { enforceRateLimit } from "@/lib/rate-limit";
import { getStripe } from "@/lib/stripe";

export const POST = withApi("/api/billing/create-portal-session", async () => {
  const user = await requireUser();
  await enforceRateLimit("checkout", user.id);

  const dbUser = await db.user.findUniqueOrThrow({ where: { id: user.id } });
  if (!dbUser.stripeCustomerId) {
    throw new ApiError("VALIDATION_ERROR", "No billing account exists yet. Make a purchase first.");
  }

  const session = await getStripe().billingPortal.sessions.create({
    customer: dbUser.stripeCustomerId,
    return_url: `${env.appUrl}/dashboard/billing`,
  });
  return json({ url: session.url });
});
