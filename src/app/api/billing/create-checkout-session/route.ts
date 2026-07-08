import { NextResponse } from "next/server";
import { withApi, parseBody } from "@/lib/api";
import { trackEvent } from "@/lib/analytics";
import { requireUser } from "@/lib/authz";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { ApiError } from "@/lib/errors";
import { readIdempotencyKey, withIdempotency } from "@/lib/idempotency";
import { logger } from "@/lib/logger";
import { PRODUCTS } from "@/lib/plans";
import { enforceRateLimit } from "@/lib/rate-limit";
import { getStripe } from "@/lib/stripe";
import { checkoutSchema } from "@/lib/validation";

export const POST = withApi("/api/billing/create-checkout-session", async (req, ctx) => {
  const user = await requireUser();
  await enforceRateLimit("checkout", user.id);
  const idempotencyKey = readIdempotencyKey(req);
  const body = await parseBody(req, checkoutSchema);

  const product = PRODUCTS[body.productKey];
  const priceId = product.priceId();
  if (!priceId) {
    throw new ApiError("PAYMENT_REQUIRED", "This product is not configured in this environment.", {
      status: 503,
    });
  }

  const stripe = getStripe();

  const result = await withIdempotency(
    { key: idempotencyKey, scope: "billing.checkout", userId: user.id, body },
    async () => {
      // Ensure a Stripe customer, so subscriptions and the portal work.
      let dbUser = await db.user.findUniqueOrThrow({ where: { id: user.id } });
      if (!dbUser.stripeCustomerId) {
        const customer = await stripe.customers.create(
          { email: dbUser.email, metadata: { userId: user.id } },
          { idempotencyKey: `${idempotencyKey}:customer` },
        );
        dbUser = await db.user.update({
          where: { id: user.id },
          data: { stripeCustomerId: customer.id },
        });
      }

      // Pass our idempotency key through to Stripe so retries are safe there too.
      const session = await stripe.checkout.sessions.create(
        {
          customer: dbUser.stripeCustomerId!,
          mode: product.mode,
          line_items: [{ price: priceId, quantity: 1 }],
          success_url: `${env.appUrl}/dashboard/billing?checkout=success`,
          cancel_url: `${env.appUrl}/pricing?checkout=cancelled`,
          client_reference_id: user.id,
          metadata: { userId: user.id, productKey: product.key },
        },
        { idempotencyKey: `${idempotencyKey}:session` },
      );

      await db.payment.create({
        data: {
          userId: user.id,
          stripeCheckoutSessionId: session.id,
          productKey: product.key,
          amount: session.amount_total ?? 0,
          currency: session.currency ?? "gbp",
          status: "PENDING",
        },
      });

      logger.info("Checkout session created", {
        requestId: ctx.requestId,
        userId: user.id,
        productKey: product.key,
        route: "/api/billing/create-checkout-session",
      });
      trackEvent(user.id, "checkout_started", { productKey: product.key });
      return { status: 201, body: { url: session.url, sessionId: session.id } };
    },
  );

  return NextResponse.json(result.body, { status: result.status });
});
