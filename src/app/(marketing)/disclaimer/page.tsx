import type { Metadata } from "next";

export const metadata: Metadata = { title: "Disclaimer" };

export default function DisclaimerPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-6 py-16">
      <h1 className="text-3xl font-bold">Disclaimer</h1>
      <div className="mt-6 space-y-4 text-sm leading-relaxed text-ink-secondary">
        <p className="rounded-lg border border-hairline bg-surface p-4 font-medium text-foreground">
          GrowthLens provides analytics, estimates and content recommendations. It does not guarantee follower growth,
          revenue, brand deals, platform reach, or account performance.
        </p>
        <p>
          Growth projections are scenario-based estimates derived from the data you supply and stated assumptions about
          behaviour changes. Actual results depend on many factors outside our control, including platform algorithm
          changes, audience behaviour and content execution.
        </p>
        <p>
          Scores are diagnostic aids, not judgements of creative worth, and may change as you supply more complete
          data.
        </p>
      </div>
    </div>
  );
}
