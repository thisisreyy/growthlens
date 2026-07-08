/**
 * Central, server-side environment access.
 *
 * Values are read lazily so the app can build and boot without every
 * integration configured; each integration module checks its own
 * `isXConfigured` flag and degrades gracefully (or throws at call time
 * for hard requirements such as Stripe secret keys).
 */

function str(name: string): string | undefined {
  const v = process.env[name];
  return v && v.length > 0 ? v : undefined;
}

function bool(name: string, fallback = false): boolean {
  const v = str(name);
  if (v === undefined) return fallback;
  return v === "true" || v === "1";
}

export const env = {
  get databaseUrl() {
    return str("DATABASE_URL");
  },
  get appUrl() {
    return str("NEXT_PUBLIC_APP_URL") ?? "http://localhost:3000";
  },
  get authSecret() {
    return str("AUTH_SECRET");
  },

  // AI
  get aiProvider() {
    return (str("AI_PROVIDER") ?? "mock") as "anthropic" | "openai" | "mock";
  },
  get anthropicApiKey() {
    return str("ANTHROPIC_API_KEY");
  },
  get openaiApiKey() {
    return str("OPENAI_API_KEY");
  },

  // Stripe
  get stripeSecretKey() {
    return str("STRIPE_SECRET_KEY");
  },
  get stripeWebhookSecret() {
    return str("STRIPE_WEBHOOK_SECRET");
  },
  get stripePriceFullAudit() {
    return str("STRIPE_PRICE_FULL_AUDIT");
  },
  get stripePriceStrategy() {
    return str("STRIPE_PRICE_STRATEGY");
  },
  get stripePriceMonthlyPro() {
    return str("STRIPE_PRICE_MONTHLY_PRO");
  },

  // Upstash
  get upstashRedisUrl() {
    return str("UPSTASH_REDIS_REST_URL");
  },
  get upstashRedisToken() {
    return str("UPSTASH_REDIS_REST_TOKEN");
  },

  // Object storage (R2 / S3-compatible)
  get r2AccountId() {
    return str("R2_ACCOUNT_ID");
  },
  get r2AccessKeyId() {
    return str("R2_ACCESS_KEY_ID");
  },
  get r2SecretAccessKey() {
    return str("R2_SECRET_ACCESS_KEY");
  },
  get r2BucketName() {
    return str("R2_BUCKET_NAME");
  },
  get r2PublicUrl() {
    return str("R2_PUBLIC_URL");
  },
  get r2Endpoint() {
    // Explicit endpoint wins (e.g. MinIO/localstack); otherwise derive R2's.
    return str("R2_ENDPOINT") ?? (this.r2AccountId ? `https://${this.r2AccountId}.r2.cloudflarestorage.com` : undefined);
  },

  // Encryption
  get encryptionKey() {
    return str("ENCRYPTION_KEY");
  },

  // Email
  get resendApiKey() {
    return str("RESEND_API_KEY");
  },
  get emailFrom() {
    return str("EMAIL_FROM") ?? "GrowthLens <onboarding@resend.dev>";
  },

  // Observability
  get sentryDsn() {
    return str("SENTRY_DSN") ?? str("NEXT_PUBLIC_SENTRY_DSN");
  },
  get posthogKey() {
    return str("NEXT_PUBLIC_POSTHOG_KEY");
  },
  get posthogHost() {
    return str("NEXT_PUBLIC_POSTHOG_HOST") ?? "https://eu.i.posthog.com";
  },

  // Feature flags (env defaults; DB flags can override - see lib/flags.ts)
  get enableInstagramOauth() {
    return bool("ENABLE_INSTAGRAM_OAUTH", false);
  },
  get metaAppId() {
    return str("META_APP_ID");
  },
  get metaAppSecret() {
    return str("META_APP_SECRET");
  },
  get metaRedirectUri() {
    return str("META_REDIRECT_URI");
  },
};

export const isStripeConfigured = () => Boolean(env.stripeSecretKey);
export const isStorageConfigured = () =>
  Boolean(env.r2AccessKeyId && env.r2SecretAccessKey && env.r2BucketName && env.r2Endpoint);
export const isUpstashConfigured = () => Boolean(env.upstashRedisUrl && env.upstashRedisToken);
export const isResendConfigured = () => Boolean(env.resendApiKey);
export const isPosthogConfigured = () => Boolean(env.posthogKey);
