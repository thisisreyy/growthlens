import type Stripe from "stripe";
import type { Prisma, SubscriptionStatus } from "@prisma/client";
import { db } from "../db";
import { trackEvent } from "../analytics";
import { logger } from "../logger";
import { PRODUCTS, isProductKey } from "../plans";

/**
 * Stripe webhook processing, separated from the route for testability.
 * Idempotency: every event ID is recorded before processing; an event that
 * was already processed returns immediately, and business handlers are
 * additionally guarded (credits are only granted when a payment moves to
 * PAID for the first time).
 */

export function mapSubscriptionStatus(status: Stripe.Subscription.Status): SubscriptionStatus {
  switch (status) {
    case "active":
      return "ACTIVE";
    case "trialing":
      return "TRIALING";
    case "past_due":
    case "unpaid":
      return "PAST_DUE";
    case "canceled":
      return "CANCELLED";
    case "incomplete":
    case "incomplete_expired":
      return "INCOMPLETE";
    default:
      return "NONE";
  }
}

async function handleCheckoutCompleted(session: Stripe.Checkout.Session): Promise<void> {
  const userId = session.metadata?.userId ?? session.client_reference_id;
  const productKey = session.metadata?.productKey;
  if (!userId || !productKey || !isProductKey(productKey)) {
    logger.warn("Checkout completed without usable metadata", { sessionId: session.id });
    return;
  }
  const product = PRODUCTS[productKey];

  await db.$transaction(async (tx) => {
    const payment = await tx.payment.findUnique({
      where: { stripeCheckoutSessionId: session.id },
    });
    if (payment?.status === "PAID") return; // already granted - safe replay

    if (payment) {
      await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: "PAID",
          amount: session.amount_total ?? payment.amount,
          currency: session.currency ?? payment.currency,
          stripePaymentIntentId:
            typeof session.payment_intent === "string" ? session.payment_intent : payment.stripePaymentIntentId,
          stripeSubscriptionId:
            typeof session.subscription === "string" ? session.subscription : payment.stripeSubscriptionId,
        },
      });
    } else {
      // Webhook can arrive for sessions we didn't record (e.g. created via
      // the Stripe dashboard) - record them rather than dropping money data.
      await tx.payment.create({
        data: {
          userId,
          stripeCheckoutSessionId: session.id,
          productKey,
          amount: session.amount_total ?? 0,
          currency: session.currency ?? "gbp",
          status: "PAID",
          stripePaymentIntentId: typeof session.payment_intent === "string" ? session.payment_intent : null,
          stripeSubscriptionId: typeof session.subscription === "string" ? session.subscription : null,
        },
      });
    }

    const data: Prisma.UserUpdateInput = {};
    if (product.auditCreditsGranted > 0) data.auditCredits = { increment: product.auditCreditsGranted };
    if (product.studioCreditsGranted > 0) data.studioCredits = { increment: product.studioCreditsGranted };
    if (product.mode === "subscription") data.subscriptionStatus = "ACTIVE";
    if (typeof session.customer === "string") data.stripeCustomerId = session.customer;
    if (Object.keys(data).length > 0) {
      await tx.user.update({ where: { id: userId }, data });
    }
  });

  trackEvent(userId, "checkout_completed", { productKey, sessionId: session.id });
  if (product.mode === "subscription") {
    trackEvent(userId, "subscription_started", { productKey });
  }
  logger.info("Payment completed", { userId, productKey, sessionId: session.id });
}

async function handleSubscriptionChange(subscription: Stripe.Subscription): Promise<void> {
  const customerId = typeof subscription.customer === "string" ? subscription.customer : subscription.customer.id;
  const user = await db.user.findUnique({ where: { stripeCustomerId: customerId } });
  if (!user) {
    logger.warn("Subscription event for unknown customer", { customerId });
    return;
  }
  await db.user.update({
    where: { id: user.id },
    data: { subscriptionStatus: mapSubscriptionStatus(subscription.status) },
  });
  logger.info("Subscription status synced", { userId: user.id, status: subscription.status });
}

async function handleSessionExpired(session: Stripe.Checkout.Session): Promise<void> {
  await db.payment.updateMany({
    where: { stripeCheckoutSessionId: session.id, status: "PENDING" },
    data: { status: "CANCELLED" },
  });
}

async function handleChargeRefunded(charge: Stripe.Charge): Promise<void> {
  const paymentIntentId = typeof charge.payment_intent === "string" ? charge.payment_intent : charge.payment_intent?.id;
  if (!paymentIntentId) return;
  await db.payment.updateMany({
    where: { stripePaymentIntentId: paymentIntentId },
    data: { status: "REFUNDED" },
  });
}

export async function processStripeEvent(event: Stripe.Event): Promise<void> {
  switch (event.type) {
    case "checkout.session.completed":
      await handleCheckoutCompleted(event.data.object);
      break;
    case "checkout.session.expired":
      await handleSessionExpired(event.data.object);
      break;
    case "customer.subscription.updated":
    case "customer.subscription.deleted":
      await handleSubscriptionChange(event.data.object);
      break;
    case "charge.refunded":
      await handleChargeRefunded(event.data.object);
      break;
    default:
      logger.info("Unhandled Stripe event type", { type: event.type, eventId: event.id });
  }
}

/**
 * Record-then-process with replay protection (build brief §9):
 * already-processed event IDs return { duplicate: true } without side
 * effects; failures store the error on the event row and rethrow so
 * Stripe retries (and admins can inspect/reprocess).
 */
export async function handleStripeWebhookEvent(event: Stripe.Event): Promise<{ duplicate: boolean }> {
  const existing = await db.stripeWebhookEvent.findUnique({ where: { id: event.id } });
  if (existing?.processedAt) return { duplicate: true };
  if (!existing) {
    await db.stripeWebhookEvent
      .create({
        data: {
          id: event.id,
          type: event.type,
          payload: event as unknown as Prisma.InputJsonValue,
        },
      })
      .catch(async () => {
        // Concurrent delivery raced us; if the other worker finished, replay-skip.
        const row = await db.stripeWebhookEvent.findUnique({ where: { id: event.id } });
        if (row?.processedAt) throw new DuplicateEvent();
      });
  }

  try {
    await processStripeEvent(event);
  } catch (e) {
    if (e instanceof DuplicateEvent) return { duplicate: true };
    await db.stripeWebhookEvent.update({
      where: { id: event.id },
      data: { processingError: String(e).slice(0, 2000) },
    });
    throw e;
  }

  await db.stripeWebhookEvent.update({
    where: { id: event.id },
    data: { processedAt: new Date(), processingError: null },
  });
  return { duplicate: false };
}

class DuplicateEvent extends Error {}
