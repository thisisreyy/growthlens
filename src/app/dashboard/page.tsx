import Link from "next/link";
import { requireUser } from "@/lib/authz";
import { db } from "@/lib/db";
import { formatNumber, formatPercent, formatDate } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { AuditStatusBadge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { ScoreRing } from "@/components/charts/score-ring";

type PlanDay = { day: number; task: string; format: string };

export default async function DashboardPage() {
  const user = await requireUser();

  const profiles = await db.creatorProfile.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    include: {
      metricsSnapshots: { orderBy: { recordedAt: "desc" }, take: 1 },
      goals: { orderBy: [{ priority: "asc" }, { createdAt: "desc" }], take: 1 },
    },
  });
  const latestAudit = await db.auditReport.findFirst({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    include: { creatorProfile: { select: { handle: true } } },
  });

  if (profiles.length === 0) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <EmptyState
          title="No creator profiles yet"
          description="Create your first creator profile, add your Instagram insights manually, set a goal, and generate your first growth audit."
          actionHref="/dashboard/creators/new"
          actionLabel="Create creator profile"
        />
      </div>
    );
  }

  const primary = profiles[0];
  const snapshot = primary.metricsSnapshots[0];
  const goal = primary.goals[0];
  const followers = snapshot?.followerCount ?? primary.currentFollowerCount;
  const monthlyGrowth =
    snapshot?.followerCount != null && snapshot.followerCount30dAgo != null
      ? snapshot.followerCount - snapshot.followerCount30dAgo
      : null;
  const engagementRate =
    snapshot &&
    snapshot.avgReelReach &&
    snapshot.avgReelReach > 0 &&
    (snapshot.avgLikes || snapshot.avgComments || snapshot.avgSaves || snapshot.avgShares)
      ? ((snapshot.avgLikes ?? 0) + (snapshot.avgComments ?? 0) + (snapshot.avgSaves ?? 0) + (snapshot.avgShares ?? 0)) /
        snapshot.avgReelReach
      : null;
  const goalProgress =
    goal && goal.targetValue > 0 ? Math.min(goal.currentValue / goal.targetValue, 1) : null;
  const planPreview = (latestAudit?.actionPlan14Days as PlanDay[] | null)?.slice(0, 5) ?? [];

  const nextAction = !snapshot
    ? { label: "Add your Instagram metrics", href: `/dashboard/creators/${primary.id}/metrics` }
    : !goal
      ? { label: "Set a growth goal", href: `/dashboard/creators/${primary.id}/goals` }
      : !latestAudit
        ? { label: "Generate your first audit", href: `/dashboard/creators/${primary.id}/audits` }
        : { label: "Review your latest audit", href: `/dashboard/audits/${latestAudit.id}` };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-sm text-ink-muted">@{primary.handle}</p>
        </div>
        <Link href={`/dashboard/creators/${primary.id}/audits`} className={buttonVariants()}>
          Generate audit
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Account score</CardTitle>
            <CardDescription>{latestAudit ? `Audited ${formatDate(latestAudit.createdAt)}` : "No audit yet"}</CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center">
            <ScoreRing score={latestAudit?.overallScore} size={110} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Current followers</CardTitle>
            <CardDescription>Latest snapshot</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{formatNumber(followers)}</p>
            <p className="mt-1 text-xs text-ink-muted">
              Monthly growth:{" "}
              <span className={monthlyGrowth != null && monthlyGrowth > 0 ? "text-[#006300] font-medium" : ""}>
                {monthlyGrowth != null ? `${monthlyGrowth >= 0 ? "+" : ""}${formatNumber(monthlyGrowth)}` : "—"}
              </span>
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Engagement rate</CardTitle>
            <CardDescription>Interactions ÷ Reel reach</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{formatPercent(engagementRate)}</p>
            <p className="mt-1 text-xs text-ink-muted">
              Goal progress:{" "}
              {goalProgress != null ? `${Math.round(goalProgress * 100)}% towards ${formatNumber(goal!.targetValue)}` : "no goal set"}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Next recommended action</CardTitle>
          </CardHeader>
          <CardContent className="flex items-center justify-between gap-4">
            <p className="text-sm text-ink-secondary">{nextAction.label}</p>
            <Link href={nextAction.href} className={buttonVariants({ variant: "secondary", size: "sm" })}>
              Go
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Latest audit</CardTitle>
            {latestAudit ? <CardDescription>@{latestAudit.creatorProfile.handle}</CardDescription> : null}
          </CardHeader>
          <CardContent>
            {latestAudit ? (
              <div className="flex items-center justify-between gap-4">
                <AuditStatusBadge status={latestAudit.status} />
                <Link href={`/dashboard/audits/${latestAudit.id}`} className={buttonVariants({ variant: "secondary", size: "sm" })}>
                  View report
                </Link>
              </div>
            ) : (
              <p className="text-sm text-ink-muted">
                No audits yet. Add metrics, set a goal, then generate your first audit.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {planPreview.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>Content plan preview</CardTitle>
            <CardDescription>First 5 days from your latest audit</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="divide-y divide-hairline">
              {planPreview.map((d) => (
                <li key={d.day} className="flex items-start gap-4 py-2 text-sm">
                  <span className="w-14 shrink-0 font-semibold">Day {d.day}</span>
                  <span className="flex-1 text-ink-secondary">{d.task}</span>
                  <span className="text-xs text-ink-muted">{d.format}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ) : null}

      {profiles.length > 1 ? (
        <Card>
          <CardHeader>
            <CardTitle>Other creator profiles</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {profiles.slice(1).map((p) => (
              <Link
                key={p.id}
                href={`/dashboard/creators/${p.id}`}
                className="rounded-full border border-hairline px-3 py-1 text-xs text-ink-secondary hover:bg-brand-soft"
              >
                @{p.handle}
              </Link>
            ))}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
