import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ScoreRing } from "@/components/charts/score-ring";

const steps = [
  {
    title: "Import your insights",
    body: "Add your follower history, reach, engagement and top posts manually — Instagram connection is coming and everything is designed for it.",
  },
  {
    title: "Set a growth goal",
    body: "Followers, engagement rate, Reel reach or brand-deal readiness — with your real weekly content capacity.",
  },
  {
    title: "Get your audit",
    body: "Scores, bottlenecks, a realistic timeline with three scenarios, and a 14-day content plan built from your actual data.",
  },
];

const faqs = [
  {
    q: "Do I need to connect my Instagram account?",
    a: "No. The MVP works entirely from manually imported insights. Official Instagram API connection is on the roadmap and will be optional.",
  },
  {
    q: "Will this guarantee growth?",
    a: "No — and be wary of anything that says otherwise. GrowthLens provides analytics, estimates and content recommendations. It does not guarantee follower growth, revenue, brand deals, platform reach, or account performance.",
  },
  {
    q: "What do I get in the free scan?",
    a: "One account health scan per month with headline scores and the biggest bottleneck. Full audits add the complete diagnosis, timeline scenarios, the 14-day plan and PDF export.",
  },
  {
    q: "Which AI tools do the studio prompts work with?",
    a: "Prompts are written to be tool-agnostic, so they work across common AI image and video tools.",
  },
];

export default function LandingPage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-6">
      {/* Hero */}
      <section className="flex flex-col items-center gap-6 py-24 text-center">
        <span className="rounded-full border border-hairline bg-surface px-3 py-1 text-xs text-ink-secondary">
          AI growth strategist for Instagram creators
        </span>
        <h1 className="max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl">
          Find out exactly why your Instagram is <span className="text-brand">not growing</span>.
        </h1>
        <p className="max-w-2xl text-base text-ink-secondary">
          Connect or import your Instagram insights, set a growth goal, and get a realistic timeline with a 14-day
          content plan built from your actual performance data.
        </p>
        <div className="flex gap-3">
          <Link href="/signup" className={buttonVariants({ size: "lg" })}>
            Get your free scan
          </Link>
          <Link href="/pricing" className={buttonVariants({ variant: "secondary", size: "lg" })}>
            See pricing
          </Link>
        </div>
      </section>

      {/* Report preview */}
      <section className="pb-20">
        <Card className="overflow-hidden">
          <div className="grid gap-6 p-8 sm:grid-cols-[auto_1fr] sm:items-center">
            <ScoreRing score={58} size={140} label="Account health" />
            <div>
              <h2 className="text-lg font-semibold">Your audit, at a glance</h2>
              <p className="mt-2 max-w-xl text-sm text-ink-secondary">
                Six diagnostic scores, the bottleneck holding you back, conservative / realistic / aggressive timeline
                scenarios towards your goal, and a day-by-day plan with hooks, scripts and captions written for your
                niche.
              </p>
              <div className="mt-4 flex flex-wrap gap-2 text-xs text-ink-muted">
                {["Consistency", "Engagement quality", "Reels performance", "Profile conversion", "Niche clarity", "Monetisation readiness"].map(
                  (s) => (
                    <span key={s} className="rounded-full border border-hairline px-2.5 py-1">
                      {s}
                    </span>
                  ),
                )}
              </div>
            </div>
          </div>
        </Card>
      </section>

      {/* How it works */}
      <section className="pb-20">
        <h2 className="mb-6 text-center text-2xl font-bold">How it works</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {steps.map((s, i) => (
            <Card key={s.title}>
              <CardHeader>
                <span className="text-xs font-semibold text-brand">Step {i + 1}</span>
                <CardTitle>{s.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-ink-secondary">{s.body}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="pb-24">
        <h2 className="mb-6 text-center text-2xl font-bold">Frequently asked questions</h2>
        <div className="mx-auto grid max-w-3xl gap-4">
          {faqs.map((f) => (
            <Card key={f.q}>
              <CardHeader>
                <CardTitle>{f.q}</CardTitle>
                <CardDescription className="text-sm leading-relaxed text-ink-secondary">{f.a}</CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="pb-24 text-center">
        <Card className="bg-brand text-white">
          <CardContent className="flex flex-col items-center gap-4 p-12">
            <h2 className="text-2xl font-bold">Stop guessing. Start diagnosing.</h2>
            <p className="max-w-xl text-sm text-white/80">
              Your first account scan is free — no card required.
            </p>
            <Link
              href="/signup"
              className="inline-flex h-12 items-center rounded-lg bg-white px-6 text-base font-medium text-brand-strong hover:bg-white/90"
            >
              Create your free account
            </Link>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
