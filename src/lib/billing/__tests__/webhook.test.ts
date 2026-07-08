import { beforeEach, describe, expect, it, vi } from "vitest";
import type Stripe from "stripe";

/**
 * In-memory Prisma stand-in covering exactly the calls the webhook
 * handlers make. State is reset per test.
 */
const state = {
  webhookEvents: new Map<string, { id: string; type: string; processedAt: Date | null; processingError: string | null }>(),
  payments: new Map<string, Record<string, unknown>>(), // keyed by checkout session id
  users: new Map<string, Record<string, unknown>>(),
  failProcessing: false,
};

vi.mock("@/lib/db", () => {
  const tx = {
    payment: {
      findUnique: async ({ where }: { where: { stripeCheckoutSessionId: string } }) =>
        state.payments.get(where.stripeCheckoutSessionId) ?? null,
      update: async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
        const row = [...state.payments.values()].find((p) => p.id === where.id)!;
        Object.assign(row, data);
        return row;
      },
      create: async ({ data }: { data: Record<string, unknown> }) => {
        state.payments.set(data.stripeCheckoutSessionId as string, { id: `pay_${state.payments.size}`, ...data });
        return data;
      },
    },
    user: {
      update: async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
        const user = state.users.get(where.id)!;
        for (const [k, v] of Object.entries(data)) {
          if (v && typeof v === "object" && "increment" in (v as object)) {
            user[k] = ((user[k] as number) ?? 0) + (v as { increment: number }).increment;
          } else {
            user[k] = v;
          }
        }
        return user;
      },
    },
  };
  return {
    db: {
      stripeWebhookEvent: {
        findUnique: async ({ where }: { where: { id: string } }) => state.webhookEvents.get(where.id) ?? null,
        create: async ({ data }: { data: { id: string; type: string } }) => {
          if (state.webhookEvents.has(data.id)) throw new Error("unique violation");
          state.webhookEvents.set(data.id, { ...data, processedAt: null, processingError: null });
          return data;
        },
        update: async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
          const row = state.webhookEvents.get(where.id)!;
          Object.assign(row, data);
          return row;
        },
      },
      payment: {
        updateMany: async () => ({ count: 0 }),
      },
      user: {
        findUnique: async ({ where }: { where: { stripeCustomerId: string } }) =>
          [...state.users.values()].find((u) => u.stripeCustomerId === where.stripeCustomerId) ?? null,
        update: tx.user.update,
      },
      $transaction: async (fn: (t: typeof tx) => Promise<unknown>) => {
        if (state.failProcessing) throw new Error("simulated db failure");
        return fn(tx);
      },
    },
  };
});

import { handleStripeWebhookEvent, mapSubscriptionStatus } from "../webhook";

function checkoutEvent(id: string): Stripe.Event {
  return {
    id,
    type: "checkout.session.completed",
    data: {
      object: {
        id: "cs_test_1",
        object: "checkout.session",
        amount_total: 4900,
        currency: "gbp",
        customer: "cus_1",
        payment_intent: "pi_1",
        subscription: null,
        client_reference_id: "user_1",
        metadata: { userId: "user_1", productKey: "FULL_AUDIT" },
      },
    },
  } as unknown as Stripe.Event;
}

beforeEach(() => {
  state.webhookEvents.clear();
  state.payments.clear();
  state.users.clear();
  state.failProcessing = false;
  state.users.set("user_1", { id: "user_1", auditCredits: 0, studioCredits: 0, stripeCustomerId: "cus_1" });
  state.payments.set("cs_test_1", {
    id: "pay_1",
    userId: "user_1",
    stripeCheckoutSessionId: "cs_test_1",
    productKey: "FULL_AUDIT",
    amount: 0,
    currency: "gbp",
    status: "PENDING",
  });
});

describe("handleStripeWebhookEvent", () => {
  it("marks the payment paid and grants credits once", async () => {
    const result = await handleStripeWebhookEvent(checkoutEvent("evt_1"));
    expect(result.duplicate).toBe(false);

    const payment = state.payments.get("cs_test_1")!;
    expect(payment.status).toBe("PAID");
    expect(payment.amount).toBe(4900);

    const user = state.users.get("user_1")!;
    expect(user.auditCredits).toBe(1); // FULL_AUDIT grants 1 audit credit
    expect(user.studioCredits).toBe(20); // and 20 studio credits

    expect(state.webhookEvents.get("evt_1")?.processedAt).toBeInstanceOf(Date);
  });

  it("is idempotent: replaying the same event ID does nothing", async () => {
    await handleStripeWebhookEvent(checkoutEvent("evt_1"));
    const replay = await handleStripeWebhookEvent(checkoutEvent("evt_1"));

    expect(replay.duplicate).toBe(true);
    const user = state.users.get("user_1")!;
    expect(user.auditCredits).toBe(1); // not granted twice
  });

  it("does not double-grant when Stripe sends a second event for the same session", async () => {
    await handleStripeWebhookEvent(checkoutEvent("evt_1"));
    await handleStripeWebhookEvent(checkoutEvent("evt_2")); // new event ID, same session

    const user = state.users.get("user_1")!;
    expect(user.auditCredits).toBe(1); // payment already PAID - skipped
  });

  it("stores the processing error and rethrows so Stripe retries", async () => {
    state.failProcessing = true;
    await expect(handleStripeWebhookEvent(checkoutEvent("evt_1"))).rejects.toThrow("simulated db failure");
    const row = state.webhookEvents.get("evt_1")!;
    expect(row.processedAt).toBeNull();
    expect(row.processingError).toContain("simulated db failure");

    // Retry after the failure succeeds and processes normally.
    state.failProcessing = false;
    const retry = await handleStripeWebhookEvent(checkoutEvent("evt_1"));
    expect(retry.duplicate).toBe(false);
    expect(state.users.get("user_1")!.auditCredits).toBe(1);
  });

  it("syncs subscription status changes onto the user", async () => {
    const event = {
      id: "evt_sub_1",
      type: "customer.subscription.updated",
      data: { object: { object: "subscription", customer: "cus_1", status: "past_due" } },
    } as unknown as Stripe.Event;

    await handleStripeWebhookEvent(event);
    expect(state.users.get("user_1")!.subscriptionStatus).toBe("PAST_DUE");
  });
});

describe("mapSubscriptionStatus", () => {
  it("maps Stripe statuses to the local enum", () => {
    expect(mapSubscriptionStatus("active")).toBe("ACTIVE");
    expect(mapSubscriptionStatus("trialing")).toBe("TRIALING");
    expect(mapSubscriptionStatus("past_due")).toBe("PAST_DUE");
    expect(mapSubscriptionStatus("unpaid")).toBe("PAST_DUE");
    expect(mapSubscriptionStatus("canceled")).toBe("CANCELLED");
    expect(mapSubscriptionStatus("incomplete")).toBe("INCOMPLETE");
    expect(mapSubscriptionStatus("paused" as never)).toBe("NONE");
  });
});
