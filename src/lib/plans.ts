import { env } from "./env";

/**
 * Product catalogue and plan entitlements. Prices live in Stripe and are
 * referenced through environment-driven price IDs so environments can point
 * at different Stripe products without code changes.
 */

export type ProductKey = "FULL_AUDIT" | "STRATEGY" | "MONTHLY_PRO";

export type ProductConfig = {
  key: ProductKey;
  name: string;
  description: string;
  mode: "payment" | "subscription";
  /** One-off credits granted on successful payment. */
  auditCreditsGranted: number;
  studioCreditsGranted: number;
  priceId: () => string | undefined;
};

export const PRODUCTS: Record<ProductKey, ProductConfig> = {
  FULL_AUDIT: {
    key: "FULL_AUDIT",
    name: "Full audit",
    description: "One complete AI growth audit with PDF export and 20 AI Studio generations.",
    mode: "payment",
    auditCreditsGranted: 1,
    studioCreditsGranted: 20,
    priceId: () => env.stripePriceFullAudit,
  },
  STRATEGY: {
    key: "STRATEGY",
    name: "Audit + 30-day strategy",
    description: "A full audit plus a 30-day strategy and 50 AI Studio generations.",
    mode: "payment",
    auditCreditsGranted: 1,
    studioCreditsGranted: 50,
    priceId: () => env.stripePriceStrategy,
  },
  MONTHLY_PRO: {
    key: "MONTHLY_PRO",
    name: "Monthly Growth OS",
    description: "4 audits and 200 AI Studio generations per month, recurring reports.",
    mode: "subscription",
    auditCreditsGranted: 0,
    studioCreditsGranted: 0,
    priceId: () => env.stripePriceMonthlyPro,
  },
};

export const PLANS = {
  FREE: {
    auditsPerMonth: 0,
    freeScansPerMonth: 1,
    studioGenerationsPerMonth: 5,
  },
  MONTHLY_PRO: {
    auditsPerMonth: 4,
    studioGenerationsPerMonth: 200,
  },
} as const;

export function isProductKey(value: string): value is ProductKey {
  return value in PRODUCTS;
}
