import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/authz";
import { db } from "@/lib/db";
import { formatDate, formatNumber } from "@/lib/utils";
import type { TimelineProjection } from "@/lib/audit/projection";
import { buttonVariants } from "@/components/ui/button";
import { AuditStatusBadge, Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ScoreRing } from "@/components/charts/score-ring";
import { ScoreBars } from "@/components/charts/score-bars";
import { ProjectionChart } from "@/components/charts/projection-chart";
import { AuditProgress, RetryAuditButton } from "@/components/audits/audit-progress";

export const metadata = { title: "Audit report" };

type Bottleneck = { bottleneck: string; evidence: string; severity: string; fix: string };
type PlanDay = { day: number; task: string; format: string; example: string; successMetric: string };
type ReelScript = { title: string; hook: string; script: string; shotList: string[]; caption: string; cta: string };
type CarouselOutline = { title: string; slides: string[]; caption: string };
type ContentExamples = {
  hooks?: string[];
  reelScripts?: ReelScript[];
  carouselOutlines?: CarouselOutline[];
  storyIdeas?: string[];
};
type StudioPrompts = { videoPrompts?: string[]; imagePrompts?: string[]; editingInstructions?: string[] };
type Pillar = { pillar: string; rationale: string; exampleIdeas: string[] };
type Patterns = { top?: string[]; weak?: string[] };

const sections = [
  { id: "scorecard", label: "Scorecard" },
  { id: "diagnosis", label: "Diagnosis" },
  { id: "bottlenecks", label: "Bottlenecks" },
  { id: "timeline", label: "Timeline" },
  { id: "plan", label: "14-day plan" },
  { id: "examples", label: "Content examples" },
  { id: "prompts", label: "AI studio prompts" },
];

export default async function AuditReportPage({ params }: { params: Promise<{ auditId: string }> }) {
  const { auditId } = await params;
  const user = await requireUser();
  const audit = await db.auditReport.findFirst({
    where: user.role === "ADMIN" ? { id: auditId } : { id: auditId, userId: user.id },
    include: { creatorProfile: { select: { handle: true, id: true } } },
  });
  if (!audit) notFound();

  if (audit.status === "QUEUED" || audit.status === "PROCESSING") {
    return (
      <div className="space-y-6">
        <Header audit={audit} />
        <AuditProgress auditId={audit.id} status={audit.status} />
      </div>
    );
  }

  if (audit.status !== "COMPLETED") {
    return (
      <div className="space-y-6">
        <Header audit={audit} />
        <Card>
          <CardContent className="flex flex-col items-center gap-3 p-12 text-center">
            <p className="text-sm font-semibold">This audit {audit.status === "FAILED" ? "failed" : "was cancelled"}.</p>
            {audit.errorMessage ? <p className="max-w-md text-xs text-ink-muted">{audit.errorMessage}</p> : null}
            <p className="text-xs text-ink-muted">Your usage was not charged for failed audits.</p>
            {audit.status === "FAILED" ? <RetryAuditButton auditId={audit.id} /> : null}
          </CardContent>
        </Card>
      </div>
    );
  }

  const scores = [
    { name: "Content consistency", score: audit.contentConsistencyScore ?? 0 },
    { name: "Engagement quality", score: audit.engagementQualityScore ?? 0 },
    { name: "Reels performance", score: audit.reelsPerformanceScore ?? 0 },
    { name: "Profile conversion", score: audit.profileConversionScore ?? 0 },
    { name: "Niche clarity", score: audit.nicheClarityScore ?? 0 },
    { name: "Monetisation readiness", score: audit.monetisationReadinessScore ?? 0 },
  ];
  const strengths = (audit.strengths as string[] | null) ?? [];
  const weaknesses = (audit.weaknesses as string[] | null) ?? [];
  const bottlenecks = (audit.bottlenecks as Bottleneck[] | null) ?? [];
  const patterns = (audit.contentPatterns as Patterns | null) ?? {};
  const pillars = (audit.contentPillars as Pillar[] | null) ?? [];
  const projection = audit.timelineProjection as TimelineProjection | null;
  const plan = (audit.actionPlan14Days as PlanDay[] | null) ?? [];
  const examples = (audit.contentExamples as ContentExamples | null) ?? {};
  const prompts = (audit.aiStudioPrompts as StudioPrompts | null) ?? {};

  return (
    <div className="space-y-6">
      <Header audit={audit} showPdf={Boolean(audit.pdfKey)} />

      <div className="flex gap-8">
        {/* Sticky section nav */}
        <aside className="hidden w-44 shrink-0 lg:block">
          <nav className="sticky top-24 space-y-1">
            {sections.map((s) => (
              <a
                key={s.id}
                href={`#${s.id}`}
                className="block rounded-lg px-3 py-1.5 text-sm text-ink-secondary hover:bg-brand-soft hover:text-foreground"
              >
                {s.label}
              </a>
            ))}
          </nav>
        </aside>

        <div className="min-w-0 flex-1 space-y-6">
          {/* Scorecard */}
          <section id="scorecard" className="scroll-mt-24">
            <Card>
              <CardHeader>
                <CardTitle>Scorecard</CardTitle>
                <CardDescription>Deterministic metrics first, AI interpretation second</CardDescription>
              </CardHeader>
              <CardContent className="grid gap-6 sm:grid-cols-[auto_1fr] sm:items-center">
                <ScoreRing score={audit.overallScore} size={140} label="Overall" />
                <ScoreBars data={scores} />
              </CardContent>
            </Card>
          </section>

          {/* Diagnosis */}
          <section id="diagnosis" className="scroll-mt-24 space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Executive summary</CardTitle>
              </CardHeader>
              <CardContent className="text-sm leading-relaxed text-ink-secondary">
                {audit.executiveSummary}
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Growth diagnosis</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-sm leading-relaxed text-ink-secondary">
                <p>{audit.diagnosis}</p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <p className="mb-1 font-medium text-foreground">Strengths</p>
                    <ul className="list-disc space-y-1 pl-4">
                      {strengths.map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="mb-1 font-medium text-foreground">Weaknesses</p>
                    <ul className="list-disc space-y-1 pl-4">
                      {weaknesses.map((w, i) => (
                        <li key={i}>{w}</li>
                      ))}
                    </ul>
                  </div>
                </div>
                {(patterns.top?.length || patterns.weak?.length) ? (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <p className="mb-1 font-medium text-foreground">Winning content patterns</p>
                      <ul className="list-disc space-y-1 pl-4">
                        {(patterns.top ?? []).map((p, i) => (
                          <li key={i}>{p}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <p className="mb-1 font-medium text-foreground">Weak content patterns</p>
                      <ul className="list-disc space-y-1 pl-4">
                        {(patterns.weak ?? []).map((p, i) => (
                          <li key={i}>{p}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                ) : null}
                {pillars.length ? (
                  <div>
                    <p className="mb-2 font-medium text-foreground">Recommended content pillars</p>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {pillars.map((p, i) => (
                        <div key={i} className="rounded-lg border border-hairline p-3">
                          <p className="font-medium text-foreground">{p.pillar}</p>
                          <p className="mt-1 text-xs">{p.rationale}</p>
                          <ul className="mt-2 list-disc pl-4 text-xs">
                            {p.exampleIdeas.map((e, j) => (
                              <li key={j}>{e}</li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          </section>

          {/* Bottlenecks */}
          <section id="bottlenecks" className="scroll-mt-24">
            <Card>
              <CardHeader>
                <CardTitle>Key bottlenecks</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {bottlenecks.map((b, i) => (
                  <div key={i} className="rounded-lg border border-hairline p-4">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-sm font-semibold">{b.bottleneck}</p>
                      <Badge variant={b.severity === "high" ? "critical" : b.severity === "medium" ? "warning" : "outline"}>
                        {b.severity}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-ink-muted">Evidence: {b.evidence}</p>
                    <p className="mt-2 text-sm text-ink-secondary">Fix: {b.fix}</p>
                  </div>
                ))}
              </CardContent>
            </Card>
          </section>

          {/* Timeline */}
          {projection ? (
            <section id="timeline" className="scroll-mt-24">
              <Card>
                <CardHeader>
                  <CardTitle>Timeline projection - {projection.goal}</CardTitle>
                  <CardDescription>
                    {formatNumber(projection.currentValue)} → {formatNumber(projection.targetValue)} · confidence:{" "}
                    {projection.confidence}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <ProjectionChart projection={projection} />
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {(
                      [
                        ["Current pace", projection.currentPace],
                        ["Conservative", projection.conservative],
                        ["Realistic", projection.realistic],
                        ["Aggressive", projection.aggressive],
                      ] as const
                    ).map(([label, s]) => (
                      <div key={label} className="rounded-lg border border-hairline p-3">
                        <p className="text-xs font-medium text-ink-muted">{label}</p>
                        <p className="mt-1 text-lg font-bold">
                          {s.estimatedMonths === null ? "-" : `${s.estimatedMonths} mo`}
                        </p>
                        <p className="text-xs text-ink-muted">~{formatNumber(s.monthlyGain)} / month</p>
                        <p className="mt-2 text-[11px] leading-relaxed text-ink-muted">{s.assumptions.join("; ")}</p>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-ink-muted">{projection.disclaimer}</p>
                </CardContent>
              </Card>
            </section>
          ) : null}

          {/* Plan */}
          <section id="plan" className="scroll-mt-24">
            <Card>
              <CardHeader>
                <CardTitle>14-day action plan</CardTitle>
              </CardHeader>
              <CardContent className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-hairline text-xs text-ink-muted">
                      <th className="py-2 pr-4 font-medium">Day</th>
                      <th className="py-2 pr-4 font-medium">Task</th>
                      <th className="py-2 pr-4 font-medium">Format</th>
                      <th className="py-2 font-medium">Success metric</th>
                    </tr>
                  </thead>
                  <tbody>
                    {plan.map((d) => (
                      <tr key={d.day} className="border-b border-hairline align-top last:border-0">
                        <td className="py-2 pr-4 font-semibold">{d.day}</td>
                        <td className="py-2 pr-4">
                          <p>{d.task}</p>
                          <p className="mt-0.5 text-xs text-ink-muted">e.g. {d.example}</p>
                        </td>
                        <td className="py-2 pr-4 text-xs">{d.format}</td>
                        <td className="py-2 text-xs text-ink-secondary">{d.successMetric}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          </section>

          {/* Content examples */}
          <section id="examples" className="scroll-mt-24 space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Hooks</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="grid gap-2 sm:grid-cols-2">
                  {(examples.hooks ?? []).map((h, i) => (
                    <li key={i} className="rounded-lg border border-hairline p-3 text-sm">
                      {h}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
            {(examples.reelScripts ?? []).map((s, i) => (
              <Card key={i}>
                <CardHeader>
                  <CardTitle>Reel script: {s.title}</CardTitle>
                  <CardDescription>Hook: {s.hook}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-2 text-sm text-ink-secondary">
                  <p className="whitespace-pre-line">{s.script}</p>
                  <p className="text-xs">
                    <span className="font-medium text-foreground">Shots:</span> {s.shotList.join(" · ")}
                  </p>
                  <p className="text-xs">
                    <span className="font-medium text-foreground">Caption:</span> {s.caption} -{" "}
                    <span className="font-medium text-foreground">CTA:</span> {s.cta}
                  </p>
                </CardContent>
              </Card>
            ))}
            {(examples.carouselOutlines ?? []).map((c, i) => (
              <Card key={i}>
                <CardHeader>
                  <CardTitle>Carousel: {c.title}</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-ink-secondary">
                  <ol className="list-decimal space-y-1 pl-5">
                    {c.slides.map((slide, j) => (
                      <li key={j}>{slide}</li>
                    ))}
                  </ol>
                  <p className="mt-2 text-xs">Caption: {c.caption}</p>
                </CardContent>
              </Card>
            ))}
            {(examples.storyIdeas ?? []).length ? (
              <Card>
                <CardHeader>
                  <CardTitle>Story ideas</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="list-disc space-y-1 pl-5 text-sm text-ink-secondary">
                    {(examples.storyIdeas ?? []).map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            ) : null}
          </section>

          {/* AI studio prompts */}
          <section id="prompts" className="scroll-mt-24">
            <Card>
              <CardHeader>
                <CardTitle>AI studio prompts</CardTitle>
                <CardDescription>Tool-agnostic prompts for AI image and video tools</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 text-sm text-ink-secondary">
                {(
                  [
                    ["Video prompts", prompts.videoPrompts],
                    ["Image prompts", prompts.imagePrompts],
                    ["Editing instructions", prompts.editingInstructions],
                  ] as const
                ).map(([label, items]) =>
                  items?.length ? (
                    <div key={label}>
                      <p className="mb-1 font-medium text-foreground">{label}</p>
                      <ul className="list-disc space-y-1 pl-5">
                        {items.map((p, i) => (
                          <li key={i}>{p}</li>
                        ))}
                      </ul>
                    </div>
                  ) : null,
                )}
              </CardContent>
            </Card>
          </section>

          <p className="text-xs text-ink-muted">
            GrowthLens provides analytics, estimates and content recommendations. It does not guarantee follower
            growth, revenue, brand deals, platform reach, or account performance. Generated {formatDate(audit.completedAt)}.
          </p>
        </div>
      </div>
    </div>
  );
}

function Header({
  audit,
  showPdf = false,
}: {
  audit: { id: string; status: string; createdAt: Date; creatorProfile: { handle: string; id: string } };
  showPdf?: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <p className="text-xs text-ink-muted">
          <Link href={`/dashboard/creators/${audit.creatorProfile.id}/audits`} className="hover:text-foreground">
            Audits
          </Link>{" "}
          /
        </p>
        <div className="mt-1 flex items-center gap-3">
          <h1 className="text-2xl font-bold tracking-tight">Audit - @{audit.creatorProfile.handle}</h1>
          <AuditStatusBadge status={audit.status} />
        </div>
        <p className="mt-1 text-xs text-ink-muted">Created {formatDate(audit.createdAt)}</p>
      </div>
      {showPdf ? (
        <a href={`/api/audits/${audit.id}/pdf`} className={buttonVariants({ variant: "secondary" })}>
          Download PDF
        </a>
      ) : null}
    </div>
  );
}
