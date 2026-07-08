import type { Metadata } from "next";

export const metadata: Metadata = { title: "Terms of service" };

export default function TermsPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-6 py-16">
      <h1 className="text-3xl font-bold">Terms of service</h1>
      <div className="mt-6 space-y-4 text-sm leading-relaxed text-ink-secondary">
        <p>
          This is a placeholder terms of service for the GrowthLens MVP. Replace it with reviewed terms before public
          launch.
        </p>
        <p>
          <strong>The service.</strong> GrowthLens provides AI-assisted analytics, estimates and content
          recommendations for Instagram creators. One-off purchases and subscriptions are billed through Stripe.
        </p>
        <p>
          <strong>Acceptable use.</strong> You may only import data you are entitled to use. Automated scraping of
          Instagram through GrowthLens is not permitted and not supported.
        </p>
        <p>
          <strong>No guarantees.</strong> Reports, scores and projections are estimates. See the disclaimer for
          details.
        </p>
      </div>
    </div>
  );
}
