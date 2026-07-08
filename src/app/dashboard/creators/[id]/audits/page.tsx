import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/authz";
import { db } from "@/lib/db";
import { formatDate, formatNumber } from "@/lib/utils";
import { AuditStatusBadge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { GenerateAuditForm } from "@/components/audits/generate-audit-form";

export const metadata = { title: "Audits" };

export default async function AuditsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const profile = await db.creatorProfile.findFirst({ where: { id, userId: user.id } });
  if (!profile) notFound();

  const [goals, audits, metricsCount] = await Promise.all([
    db.growthGoal.findMany({
      where: { creatorProfileId: id },
      orderBy: [{ priority: "asc" }, { createdAt: "desc" }],
    }),
    db.auditReport.findMany({
      where: { creatorProfileId: id },
      orderBy: { createdAt: "desc" },
    }),
    db.metricsSnapshot.count({ where: { creatorProfileId: id } }),
  ]);

  const goalOptions = goals.map((g) => ({
    id: g.id,
    label: `${g.goalType.replace(/_/g, " ").toLowerCase()}: ${formatNumber(g.currentValue)} → ${formatNumber(g.targetValue)}`,
  }));

  return (
    <div className="space-y-6">
      <GenerateAuditForm profileId={id} goals={goalOptions} hasMetrics={metricsCount > 0} />

      {audits.length === 0 ? (
        <EmptyState
          title="No audits yet"
          description="Generate your first audit to get scores, a diagnosis, timeline scenarios and a 14-day content plan."
        />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Audit history</CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-hairline text-xs text-ink-muted">
                  <th className="py-2 pr-4 font-medium">Created</th>
                  <th className="py-2 pr-4 font-medium">Type</th>
                  <th className="py-2 pr-4 font-medium">Status</th>
                  <th className="py-2 pr-4 font-medium">Score</th>
                  <th className="py-2 font-medium" />
                </tr>
              </thead>
              <tbody>
                {audits.map((a) => (
                  <tr key={a.id} className="border-b border-hairline last:border-0">
                    <td className="py-2 pr-4">{formatDate(a.createdAt)}</td>
                    <td className="py-2 pr-4 text-xs">{a.auditType.replace(/_/g, " ")}</td>
                    <td className="py-2 pr-4">
                      <AuditStatusBadge status={a.status} />
                    </td>
                    <td className="py-2 pr-4">{a.overallScore ?? "-"}</td>
                    <td className="py-2 text-right">
                      <Link href={`/dashboard/audits/${a.id}`} className="text-xs font-medium text-brand hover:underline">
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
