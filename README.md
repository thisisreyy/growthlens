# GrowthLens

AI Instagram growth strategist for creators.

GrowthLens analyses a creator's imported Instagram performance data, diagnoses what is holding growth back, and produces a structured audit: health scores, bottlenecks, a realistic goal timeline (conservative / realistic / aggressive scenarios), a 14-day content plan, ready-to-use content examples and tool-agnostic AI studio prompts - exportable as a PDF.

> GrowthLens provides analytics, estimates and content recommendations. It does not guarantee follower growth, revenue, brand deals, platform reach, or account performance.

## Features

- **Email/password authentication** (Auth.js v5, OAuth-ready architecture) with USER/ADMIN roles
- **Creator profiles** - handle, niche, audience, brand voice, bio, capacity, competitors, screenshot upload
- **Manual data import** - metrics snapshots (followers, reach, engagement, cadence) and top/bottom post performance
- **Growth goals** - six goal types with target values, dates, priority and preferred formats
- **AI audits** - deterministic scoring + AI interpretation, run as background jobs with retry and email notification
- **Timeline simulation** - current pace plus three scenario projections, never presented as a guarantee
- **AI Studio** - hooks, scripts, shot lists, captions, carousels, story ideas, thumbnails, voiceovers, image/video prompts, editing instructions
- **PDF export** - full report rendered server-side and stored in object storage behind signed URLs
- **Stripe payments** - free scan, one-off audits, monthly subscription; verified + idempotent webhooks
- **Production hygiene** - idempotency keys on all retryable mutations, rate limiting, Zod validation everywhere, ownership checks on every data access, structured logs with request IDs, Sentry, PostHog
- **Admin dashboard** - users, profiles, audits, payments, failed jobs with retry, feature flag toggles
- **Instagram API integration stub** - provider abstraction + encrypted token storage design behind `ENABLE_INSTAGRAM_OAUTH` (no unofficial scraping)

## Tech Stack

| Concern | Choice |
|---|---|
| Framework | Next.js 16 (App Router) + TypeScript + Tailwind CSS v4 |
| Database | PostgreSQL + Prisma ORM |
| Auth | Auth.js v5 (credentials provider, JWT sessions) |
| Background jobs | Inngest |
| AI | Provider abstraction - Anthropic Claude (structured outputs), OpenAI, or deterministic mock |
| Payments | Stripe Checkout + Billing + Customer Portal |
| Object storage | Cloudflare R2 / any S3-compatible (signed URLs) |
| Rate limiting | Upstash Redis (in-memory fallback in dev) |
| Email | Resend |
| Observability | Sentry, PostHog, structured JSON logs |
| Charts / PDF | Recharts / @react-pdf/renderer |
| Tests | Vitest |

## Architecture

```
User → Next.js App Router (pages + protected API routes)
     → Zod validation → ownership checks → rate limits → idempotency
     → PostgreSQL via Prisma
     → Inngest job queue → audit engine (deterministic metrics → AI provider → merged scores)
     → PDF generator → object storage (signed URLs)
     → Stripe (checkout, webhooks, portal)
     → Sentry + PostHog + structured logs
```

Key directories:

```
prisma/                 schema, migrations, seed
src/app/                pages ((marketing), (auth), dashboard, admin) and api/ routes
src/lib/                core services (auth, db, errors, idempotency, rate-limit,
                        entitlements, storage, stripe, crypto, flags, validation)
src/lib/audit/          deterministic metrics, projections, audit input assembly
src/lib/ai/             AIProvider interface + anthropic/openai/mock implementations
src/lib/pdf/            audit PDF renderer
src/inngest/            job client + functions (audit.generate, instagram.sync stub)
src/components/         UI components (charts, forms, admin controls)
```

## Local Setup

Requirements: Node 20+, Docker (for Postgres/Redis) or your own Postgres.

```bash
git clone <repo> && cd growthlens
npm install

cp .env.example .env
# set AUTH_SECRET (openssl rand -base64 32) and DATABASE_URL

docker compose up -d          # Postgres 16 + Redis 7
npm run db:migrate            # apply migrations
npm run db:seed               # demo user, profile, metrics, goal, completed audit

npm run dev                   # http://localhost:3000
npx inngest-cli@latest dev    # background job runner (separate terminal)
```

Seed logins (dev only): `demo@growthlens.test` / `demo-password-123` and `admin@growthlens.test` / `demo-password-123` (override with `SEED_DEMO_PASSWORD`).

With `AI_PROVIDER=mock` (the default) audits run end-to-end without any API keys or cost.

## Environment Variables

See [.env.example](.env.example) for the full annotated list. The app boots with only `DATABASE_URL` + `AUTH_SECRET`; every integration degrades gracefully when unconfigured:

| Group | Variables | Behaviour when missing |
|---|---|---|
| Core | `DATABASE_URL`, `AUTH_SECRET`, `NEXT_PUBLIC_APP_URL` | required |
| AI | `AI_PROVIDER`, `ANTHROPIC_API_KEY` / `OPENAI_API_KEY` | mock provider |
| Stripe | `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_*` | checkout returns 503 |
| Storage | `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME` | uploads/PDF skipped |
| Rate limiting | `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | in-memory fallback |
| Email | `RESEND_API_KEY`, `EMAIL_FROM` | emails skipped |
| Observability | `SENTRY_DSN`, `NEXT_PUBLIC_POSTHOG_KEY` | no-ops |
| Encryption | `ENCRYPTION_KEY` (32-byte base64) | needed only for Instagram tokens |
| Instagram | `ENABLE_INSTAGRAM_OAUTH`, `META_APP_ID/SECRET/REDIRECT_URI` | feature disabled |

## Database Setup

- Schema: [prisma/schema.prisma](prisma/schema.prisma)
- Apply migrations: `npm run db:migrate` (deploy) or `npm run db:migrate:dev` (create new)
- Seed: `npm run db:seed` (refuses to run when `NODE_ENV=production`)

## Running Tests

```bash
npm test            # vitest: scoring, projections, entitlements, idempotency,
                    # validation schemas, webhook idempotency, token encryption
npm run typecheck
npm run lint
```

## Deployment

Target: **Vercel** (app) + **Neon/Supabase** (Postgres) + **Upstash** (Redis) + **Cloudflare R2** (storage) + **Inngest Cloud** (jobs) + **Stripe** + **Sentry/PostHog**.

1. Create the Postgres database and run `npm run db:migrate` against it
2. Import the repo into Vercel; set all environment variables
3. Connect the Inngest integration (or set `INNGEST_EVENT_KEY`/`INNGEST_SIGNING_KEY`) - the serve endpoint is `/api/inngest`
4. Add a Stripe webhook endpoint for `https://<domain>/api/webhooks/stripe` with events: `checkout.session.completed`, `checkout.session.expired`, `customer.subscription.updated`, `customer.subscription.deleted`, `charge.refunded`; copy the signing secret to `STRIPE_WEBHOOK_SECRET`
5. Create the three Stripe prices and set `STRIPE_PRICE_FULL_AUDIT`, `STRIPE_PRICE_STRATEGY`, `STRIPE_PRICE_MONTHLY_PRO`

CI (GitHub Actions) runs install → prisma generate → lint → typecheck → test → build on every PR and push to main; production deploys ride Vercel's Git integration.

## Security Notes

- Every route re-checks the session server-side; middleware is only the first gate
- Every data access is scoped by ownership (`userId` in the query - client-supplied user IDs are never trusted); missing rows return 404 to avoid ID probing
- Stripe webhook signatures are verified against the raw body; event IDs are recorded before processing and replays are no-ops
- All retryable mutations require an `Idempotency-Key` header (same key + same payload replays the stored response; different payload → 409)
- Uploads go directly to storage via short-lived signed URLs; type and size are allowlisted (PNG/JPG/PDF/CSV, ≤10 MB); downloads are signed too
- OAuth tokens (future Instagram integration) are encrypted at rest with AES-256-GCM (`ENCRYPTION_KEY`)
- Logs are structured, carry request IDs, and redact token/secret/password-shaped keys; access tokens and raw payment payloads are never logged
- Security headers (X-Frame-Options, nosniff, referrer policy, permissions policy) are set globally

## API Overview

All mutation bodies are Zod-validated; errors use a standard envelope `{ error: { code, message, details? }, requestId }`.

| Method | Route | Notes |
|---|---|---|
| POST | `/api/auth/register` | rate-limited by IP |
| GET/POST | `/api/creator-profiles` | list/create |
| GET/PATCH/DELETE | `/api/creator-profiles/:id` | ownership enforced |
| GET/POST | `/api/creator-profiles/:id/metrics` | snapshots |
| GET/POST | `/api/creator-profiles/:id/posts` · PATCH/DELETE `/api/posts/:postId` | content performance |
| GET/POST | `/api/creator-profiles/:id/goals` · PATCH/DELETE `/api/goals/:goalId` | goals |
| GET/POST | `/api/creator-profiles/:id/audits` | POST requires `Idempotency-Key`; entitlement + rate limit; returns `202 { auditId, status }` |
| GET | `/api/audits/:auditId` · `/status` · `/pdf` | report, polling, signed PDF redirect |
| POST | `/api/audits/:auditId/retry` | owner/admin, failed audits only |
| POST | `/api/studio/generate` | `Idempotency-Key`; entitlement + rate limit |
| POST | `/api/files/presign` | signed upload URLs, allowlisted types |
| POST | `/api/billing/create-checkout-session` | `Idempotency-Key`, forwarded to Stripe |
| POST | `/api/billing/create-portal-session` | Stripe customer portal |
| POST | `/api/webhooks/stripe` | signature-verified, idempotent |
| GET/POST | `/api/admin/flags` | admin only |

Rate limits: audits 1/day free · 5/day paid; studio 5/day free · 50/day paid; presign 20/hour; checkout 10/hour.

## Background Jobs

Inngest functions served at `/api/inngest`:

- **`audit-generate`** - mark PROCESSING → re-check entitlement → load data + compute deterministic metrics → AI provider (schema-validated) → merge scores + projection → save → render/upload PDF → consume entitlement → COMPLETED → analytics + email. On failure: FAILED + error message + Sentry + email; entitlement is *not* consumed for failed audits; owner/admin can retry.
- **`instagram-sync`** - stub behind `ENABLE_INSTAGRAM_OAUTH`, ready for the official Graph API integration.

Run locally with `npx inngest-cli@latest dev` alongside `npm run dev`.

## Stripe Webhooks

Handled events: `checkout.session.completed` (mark payment PAID, grant audit/studio credits, activate subscription), `checkout.session.expired`, `customer.subscription.updated`/`.deleted` (status sync), `charge.refunded`. Processing is idempotent at two levels: the event ID ledger (`StripeWebhookEvent`) and business guards (credits only granted when a payment first transitions to PAID). Failures store the error on the event row and return 5xx so Stripe retries; admins can inspect failures.

Local testing: `stripe listen --forward-to localhost:3000/api/webhooks/stripe`.

## Instagram Connection

Users can connect their Instagram account (official Meta "Instagram API with Instagram Login", no scraping) and GrowthLens pulls profile stats, 28-day insights and recent media performance into metrics snapshots and post records automatically. Requires a professional (Business or Creator) Instagram account.

Setup:

1. Create an app at developers.facebook.com and add the **Instagram** product with **Instagram API with Instagram Login**
2. In the product's Business Login settings, add the OAuth redirect URI: `https://<your-domain>/api/social/instagram/callback` (Meta requires HTTPS, so local testing needs a tunnel such as `ngrok` or a deployed environment)
3. Copy the Instagram App ID and App Secret into `META_APP_ID` / `META_APP_SECRET`, set `META_REDIRECT_URI` to the URI from step 2, and set a 32-byte `ENCRYPTION_KEY` (`openssl rand -base64 32`) for token storage
4. Set `ENABLE_INSTAGRAM_OAUTH="true"` (or toggle the flag from the admin dashboard)
5. Add your Instagram account as a tester while the Meta app is in development mode; App Review (`instagram_business_basic`, `instagram_business_manage_insights`) is only needed to open the connection to the public

Implementation notes: the OAuth `state` is HMAC-signed with a 15-minute TTL and bound to the initiating user and profile; long-lived tokens (60 days) are stored AES-256-GCM encrypted and rotated automatically when they are within 10 days of expiry; revoked tokens mark the connection `EXPIRED` and prompt a reconnect instead of retrying; insight metrics vary by account type, so unavailable metrics are skipped rather than failing the sync.

## Known Limitations

- Instagram connection requires a Meta developer app + professional IG account; manual import remains the zero-setup path
- Growth projections are estimates, not guarantees
- Direct AI video generation (Sora/Seedance/etc.) is not included - the studio produces tool-agnostic prompts
- Password reset is not implemented for the credentials provider yet
- Privacy/terms pages are placeholders and need legal review before launch
- The in-memory rate limiter fallback is per-instance; configure Upstash in production
