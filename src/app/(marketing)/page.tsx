import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Reveal } from "@/components/marketing/reveal";
import { ScrollStory } from "@/components/marketing/scroll-story";
import { cn } from "@/lib/utils";

export default function LandingPage() {
  return (
    <>
      <ScrollStory />

      {/* Stats band */}
      <section className="border-y border-hairline bg-surface">
        <div className="mx-auto grid w-full max-w-6xl grid-cols-2 divide-hairline px-6 py-10 sm:grid-cols-4 sm:divide-x">
          {[
            ["6", "health scores per audit"],
            ["3", "timeline scenarios, never promises"],
            ["14", "days of planned content"],
            ["1", "free scan every month"],
          ].map(([n, label], i) => (
            <Reveal key={label} delay={i * 0.07} className="px-4 py-3 text-center">
              <p className="bg-linear-to-r from-brand to-[#7c5cff] bg-clip-text text-4xl font-bold text-transparent">
                {n}
              </p>
              <p className="mt-1 text-xs leading-snug text-ink-muted">{label}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto w-full max-w-6xl px-6 py-24">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand">What you get</p>
          <h2 className="mt-3 text-4xl font-bold tracking-tight">
            A strategist&apos;s brain, without the retainer
          </h2>
          <p className="mt-4 text-lg text-ink-secondary">
            Everything a good growth consultant would do in a two-hour session, computed from your real numbers.
          </p>
        </Reveal>
        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f, i) => (
            <Reveal key={f.title} delay={(i % 3) * 0.08}>
              <div className="group h-full rounded-2xl border border-hairline bg-surface p-6 transition-all duration-300 hover:-translate-y-1 hover:border-brand/30 hover:shadow-xl hover:shadow-brand/5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft text-brand transition-colors group-hover:bg-brand group-hover:text-white">
                  {f.icon}
                </div>
                <h3 className="mt-4 text-base font-bold">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-secondary">{f.body}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Honesty panel */}
      <section className="mx-auto w-full max-w-6xl px-6 pb-24">
        <Reveal>
          <div className="relative overflow-hidden rounded-3xl bg-[#17123a] px-8 py-14 text-white sm:px-14">
            <div
              className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#7c5cff]/25 blur-[90px]"
              aria-hidden
            />
            <div
              className="absolute -bottom-32 -left-16 h-72 w-72 rounded-full bg-brand/30 blur-[100px]"
              aria-hidden
            />
            <div className="relative max-w-2xl">
              <p className="text-sm font-bold uppercase tracking-[0.18em] text-[#b7a8ff]">The honest part</p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">Estimates, never promises.</h2>
              <p className="mt-4 text-base leading-relaxed text-white/75">
                Your scores come from deterministic math on your own numbers, not AI vibes. Timelines are presented as
                conservative, realistic and aggressive scenarios with the assumptions spelled out. GrowthLens does not
                guarantee followers, revenue or reach, and any tool that does is lying to you.
              </p>
              <Link
                href="/disclaimer"
                className="mt-6 inline-block text-sm font-semibold text-[#b7a8ff] underline-offset-4 hover:underline"
              >
                Read the full disclaimer
              </Link>
            </div>
          </div>
        </Reveal>
      </section>

      {/* Pricing teaser */}
      <section className="mx-auto w-full max-w-6xl px-6 pb-24">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand">Pricing</p>
          <h2 className="mt-3 text-4xl font-bold tracking-tight">Start free, pay when it earns its keep</h2>
        </Reveal>
        <div className="mt-12 grid gap-5 lg:grid-cols-3">
          {TIERS.map((t, i) => (
            <Reveal key={t.name} delay={i * 0.08}>
              <div
                className={cn(
                  "relative h-full rounded-2xl border p-7",
                  t.featured
                    ? "border-brand bg-linear-to-b from-brand-soft/60 to-surface shadow-xl shadow-brand/10"
                    : "border-hairline bg-surface",
                )}
              >
                {t.featured ? (
                  <span className="absolute -top-3 left-7 rounded-full bg-brand px-3 py-1 text-[11px] font-bold text-white">
                    Most popular
                  </span>
                ) : null}
                <h3 className="text-base font-bold">{t.name}</h3>
                <p className="mt-1 text-sm text-ink-muted">{t.tagline}</p>
                <ul className="mt-5 space-y-2.5">
                  {t.points.map((p) => (
                    <li key={p} className="flex items-start gap-2.5 text-sm text-ink-secondary">
                      <svg
                        className="mt-0.5 shrink-0 text-brand"
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        aria-hidden
                      >
                        <path d="m5 13 4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                      {p}
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          ))}
        </div>
        <Reveal className="mt-8 text-center">
          <Link href="/pricing" className={buttonVariants({ variant: "secondary", size: "lg" })}>
            Compare all plans
          </Link>
        </Reveal>
      </section>

      {/* Final CTA */}
      <section className="mx-auto w-full max-w-6xl px-6 pb-28">
        <Reveal>
          <div className="relative overflow-hidden rounded-3xl bg-linear-to-br from-brand via-[#5a45c9] to-[#7c5cff] px-8 py-16 text-center text-white sm:py-20">
            <div
              className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.06)_1px,transparent_1px)] bg-[size:44px_44px] [mask-image:radial-gradient(70%_70%_at_50%_50%,black,transparent)]"
              aria-hidden
            />
            <div className="relative">
              <h2 className="mx-auto max-w-2xl text-4xl font-bold tracking-tight sm:text-5xl">
                Your first scan is free. Your excuses aren&apos;t.
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-base text-white/80">
                Two minutes to import your insights. One honest audit of where you stand.
              </p>
              <Link
                href="/signup"
                className="mt-8 inline-flex h-12 items-center rounded-xl bg-white px-8 text-sm font-bold text-brand shadow-lg transition-transform hover:scale-[1.03]"
              >
                Get your free scan
              </Link>
            </div>
          </div>
        </Reveal>
      </section>
    </>
  );
}

const FEATURES = [
  {
    title: "Deep account audit",
    body: "Six health scores computed from your imported insights: consistency, engagement quality, Reels performance, profile conversion, niche clarity and monetisation readiness.",
    icon: (
      <FeatureIcon d="M9 19v-6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2zm0 0V9a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v10m-6 0a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2m0 0V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2z" />
    ),
  },
  {
    title: "Bottleneck diagnosis",
    body: "Not just what is underperforming, but why, with the evidence from your own numbers and a concrete fix for each bottleneck.",
    icon: <FeatureIcon d="M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zm10 2-4.35-4.35" />,
  },
  {
    title: "Timeline scenarios",
    body: "How long to your goal at your current pace, and what changes under conservative, realistic and aggressive execution. Assumptions included.",
    icon: <FeatureIcon d="M12 8v4l3 3m6-3a9 9 0 1 1-18 0 9 9 0 0 1 18 0z" />,
  },
  {
    title: "14-day action plan",
    body: "A day-by-day plan sized to your actual weekly capacity, with a success metric for every task so you know if it worked.",
    icon: <FeatureIcon d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2z" />,
  },
  {
    title: "Content studio",
    body: "Hooks, Reel scripts with shot lists, carousel outlines and captions written for your niche and voice, plus prompts for any AI tool.",
    icon: <FeatureIcon d="M15.232 5.232 18.768 8.768M16.732 3.732a2.5 2.5 0 1 1 3.536 3.536L6.5 21H3v-3.5L16.732 3.732z" />,
  },
  {
    title: "PDF reports",
    body: "Every audit exports as a clean PDF you can save, share with a brand, or print and pin above your desk.",
    icon: (
      <FeatureIcon d="M7 21h10a2 2 0 0 0 2-2V9.414a1 1 0 0 0-.293-.707l-5.414-5.414A1 1 0 0 0 12.586 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2zM13 3v5a1 1 0 0 0 1 1h5" />
    ),
  },
];

function FeatureIcon({ d }: { d: string }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <path d={d} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const TIERS = [
  {
    name: "Free scan",
    tagline: "See where you stand",
    featured: false,
    points: ["1 account scan per month", "Top-level health scores", "5 AI Studio generations / month"],
  },
  {
    name: "Full audit",
    tagline: "One-off, yours forever",
    featured: true,
    points: [
      "Complete AI growth audit",
      "Bottlenecks, timeline scenarios and 14-day plan",
      "PDF export",
      "20 AI Studio generations included",
    ],
  },
  {
    name: "Pro monthly",
    tagline: "For creators in execution mode",
    featured: false,
    points: ["4 audits every month", "200 AI Studio generations / month", "Track score changes over time"],
  },
];
