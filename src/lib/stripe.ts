import Stripe from "stripe";
import { env, isStripeConfigured } from "./env";
import { ApiError } from "./errors";

let stripe: Stripe | null = null;

export function getStripe(): Stripe {
  if (!isStripeConfigured()) {
    throw new ApiError("PAYMENT_REQUIRED", "Payments are not configured in this environment.", {
      status: 503,
    });
  }
  stripe ??= new Stripe(env.stripeSecretKey!);
  return stripe;
}
