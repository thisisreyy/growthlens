import { notFound } from "next/navigation";
import { requireUser } from "@/lib/authz";
import { db } from "@/lib/db";
import { formatDate, formatNumber } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { GoalForm } from "@/components/creators/goal-form";

export const metadata = { title: "Goals" };

export default async function GoalsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const profile = await db.creatorProfile.findFirst({ where: { id, userId: user.id } });
  if (!profile) notFound();

  const goals = await db.growthGoal.findMany({
    where: { creatorProfileId: id },
    orderBy: [{ priority: "asc" }, { createdAt: "desc" }],
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold">Set a growth goal</h2>
        <p className="text-sm text-ink-muted">
          Audits use your highest-priority goal to build the timeline projection.
        </p>
      </div>
      <GoalForm profileId={id} />

      {goals.length === 0 ? (
        <EmptyState
          title="No goals yet"
          description="Set a goal — for example, reach 10,000 followers — so your audit can simulate a realistic timeline."
        />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Goals</CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-hairline text-xs text-ink-muted">
                  <th className="py-2 pr-4 font-medium">Goal</th>
                  <th className="py-2 pr-4 font-medium">Current</th>
                  <th className="py-2 pr-4 font-medium">Target</th>
                  <th className="py-2 pr-4 font-medium">Target date</th>
                  <th className="py-2 pr-4 font-medium">Priority</th>
                  <th className="py-2 font-medium">Progress</th>
                </tr>
              </thead>
              <tbody>
                {goals.map((g) => {
                  const progress = g.targetValue > 0 ? Math.min(g.currentValue / g.targetValue, 1) : 0;
                  return (
                    <tr key={g.id} className="border-b border-hairline last:border-0">
                      <td className="py-2 pr-4">{g.goalType.replace(/_/g, " ").toLowerCase()}</td>
                      <td className="py-2 pr-4">{formatNumber(g.currentValue)}</td>
                      <td className="py-2 pr-4">{formatNumber(g.targetValue)}</td>
                      <td className="py-2 pr-4">{formatDate(g.targetDate)}</td>
                      <td className="py-2 pr-4">{g.priority}</td>
                      <td className="py-2">
                        <div className="flex items-center gap-2">
                          <div className="h-1.5 w-24 overflow-hidden rounded-full bg-hairline">
                            <div
                              className="h-full rounded-full bg-[color:var(--series-1)]"
                              style={{ width: `${Math.round(progress * 100)}%` }}
                            />
                          </div>
                          <span className="text-xs text-ink-muted">{Math.round(progress * 100)}%</span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
