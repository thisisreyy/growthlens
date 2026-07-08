import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/authz";
import { db } from "@/lib/db";
import { formatDate, formatNumber } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { AuditStatusBadge } from "@/components/ui/badge";

export default async function CreatorOverviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const profile = await db.creatorProfile.findFirst({
    where: { id, userId: user.id },
    include: {
      metricsSnapshots: { orderBy: { recordedAt: "desc" }, take: 1 },
      goals: { orderBy: [{ priority: "asc" }, { createdAt: "desc" }], take: 3 },
      audits: { orderBy: { createdAt: "desc" }, take: 3 },
      _count: { select: { posts: true } },
    },
  });
  if (!profile) notFound();
  const snapshot = profile.metricsSnapshots[0];

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Profile</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p>
            <span className="text-ink-muted">Audience:</span> {profile.targetAudience ?? "-"}
          </p>
          <p>
            <span className="text-ink-muted">Brand voice:</span> {profile.brandVoice ?? "-"}
          </p>
          <p>
            <span className="text-ink-muted">Monetisation:</span> {profile.monetisationStatus ?? "-"}
          </p>
          <p>
            <span className="text-ink-muted">Main goal:</span> {profile.primaryGoal ?? "-"}
          </p>
          <p>
            <span className="text-ink-muted">Bio:</span> {profile.bio ?? "-"}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Latest metrics</CardTitle>
          <CardDescription>
            {snapshot ? `Recorded ${formatDate(snapshot.recordedAt)}` : "No metrics yet"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {snapshot ? (
            <dl className="grid grid-cols-2 gap-2 text-sm">
              <dt className="text-ink-muted">Followers</dt>
              <dd>{formatNumber(snapshot.followerCount)}</dd>
              <dt className="text-ink-muted">Avg Reel reach</dt>
              <dd>{formatNumber(snapshot.avgReelReach)}</dd>
              <dt className="text-ink-muted">Posts / week</dt>
              <dd>{snapshot.postsPerWeek ?? "-"}</dd>
              <dt className="text-ink-muted">Imported posts</dt>
              <dd>{profile._count.posts}</dd>
            </dl>
          ) : (
            <p className="text-sm text-ink-muted">
              No metrics yet. Add your Instagram insights manually or connect your Instagram account when integration
              is available.
            </p>
          )}
          <Link
            href={`/dashboard/creators/${id}/metrics`}
            className={`${buttonVariants({ variant: "secondary", size: "sm" })} mt-4`}
          >
            {snapshot ? "Update metrics" : "Add metrics"}
          </Link>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Goals</CardTitle>
        </CardHeader>
        <CardContent>
          {profile.goals.length ? (
            <ul className="space-y-2 text-sm">
              {profile.goals.map((g) => (
                <li key={g.id} className="flex justify-between gap-4">
                  <span>{g.goalType.replace(/_/g, " ").toLowerCase()}</span>
                  <span className="text-ink-muted">
                    {formatNumber(g.currentValue)} → {formatNumber(g.targetValue)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-ink-muted">No goals yet. Set one so audits can build a timeline.</p>
          )}
          <Link
            href={`/dashboard/creators/${id}/goals`}
            className={`${buttonVariants({ variant: "secondary", size: "sm" })} mt-4`}
          >
            Manage goals
          </Link>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Recent audits</CardTitle>
        </CardHeader>
        <CardContent>
          {profile.audits.length ? (
            <ul className="space-y-2 text-sm">
              {profile.audits.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-4">
                  <Link href={`/dashboard/audits/${a.id}`} className="hover:text-brand">
                    {formatDate(a.createdAt)} · score {a.overallScore ?? "-"}
                  </Link>
                  <AuditStatusBadge status={a.status} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-ink-muted">No audits yet.</p>
          )}
          <Link
            href={`/dashboard/creators/${id}/audits`}
            className={`${buttonVariants({ size: "sm" })} mt-4`}
          >
            Generate audit
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
