import { withApi, json } from "@/lib/api";
import { handleStripeWebhookEvent } from "@/lib/billing/webhook";
import { env } from "@/lib/env";
import { ApiError } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { getStripe } from "@/lib/stripe";

/**
 * Stripe webhook endpoint: signature is verified against the raw body
 * before anything else; event IDs are stored before processing and
 * replays return 200 without side effects (see lib/billing/webhook.ts).
 */
export const POST = withApi("/api/webhooks/stripe", async (req, ctx) => {
  const signature = req.headers.get("stripe-signature");
  if (!env.stripeWebhookSecret || !signature) {
    throw new ApiError("VALIDATION_ERROR", "Webhook signature missing or webhook not configured.", {
      status: 400,
    });
  }

  const rawBody = await req.text();
  let event;
  try {
    event = getStripe().webhooks.constructEvent(rawBody, signature, env.stripeWebhookSecret);
  } catch {
    throw new ApiError("VALIDATION_ERROR", "Invalid webhook signature.", { status: 400 });
  }

  const { duplicate } = await handleStripeWebhookEvent(event);
  logger.info("Stripe webhook processed", {
    requestId: ctx.requestId,
    eventId: event.id,
    type: event.type,
    duplicate,
    route: "/api/webhooks/stripe",
  });
  return json({ received: true });
});
