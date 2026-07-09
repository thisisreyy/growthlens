import { notFound } from "next/navigation";
import { requireUser } from "@/lib/authz";
import { db } from "@/lib/db";
import { isFlagEnabled } from "@/lib/flags";
import { isInstagramConfigured } from "@/lib/social/instagram";
import { formatDate, formatNumber } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { InstagramConnectCard } from "@/components/creators/instagram-connect";
import { MetricsForm } from "@/components/creators/metrics-form";

export const metadata = { title: "Metrics" };

export default async function MetricsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ instagram?: string }>;
}) {
  const { id } = await params;
  const { instagram: banner } = await searchParams;
  const user = await requireUser();
  const profile = await db.creatorProfile.findFirst({ where: { id, userId: user.id } });
  if (!profile) notFound();

  const [snapshots, instagramEnabled, connection] = await Promise.all([
    db.metricsSnapshot.findMany({
      where: { creatorProfileId: id },
      orderBy: { recordedAt: "desc" },
      take: 12,
    }),
    isFlagEnabled("ENABLE_INSTAGRAM_OAUTH"),
    db.socialConnection.findFirst({ where: { creatorProfileId: id, platform: "INSTAGRAM" } }),
  ]);

  return (
    <div className="space-y-6">
      {instagramEnabled ? (
        <InstagramConnectCard
          profileId={id}
          banner={banner}
          configured={isInstagramConfigured()}
          connection={
            connection
              ? {
                  status: connection.status,
                  username: (connection.rawProfile as { username?: string } | null)?.username,
                  lastSyncedAt: connection.lastSyncedAt?.toISOString(),
                }
              : null
          }
        />
      ) : null}

      <div>
        <h2 className="text-lg font-semibold">Add a metrics snapshot</h2>
        <p className="text-sm text-ink-muted">
          Copy the numbers from your Instagram insights. Leave anything you don&apos;t have blank - audits will state
          the limitation instead of guessing.
        </p>
      </div>
      <MetricsForm profileId={id} />

      {snapshots.length === 0 ? (
        <EmptyState
          title="No metrics yet"
          description="Add your Instagram insights manually or connect your Instagram account when integration is available."
        />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Snapshot history</CardTitle>
            <CardDescription>Most recent first</CardDescription>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-hairline text-xs text-ink-muted">
                  <th className="py-2 pr-4 font-medium">Recorded</th>
                  <th className="py-2 pr-4 font-medium">Followers</th>
                  <th className="py-2 pr-4 font-medium">Reel reach</th>
                  <th className="py-2 pr-4 font-medium">Likes</th>
                  <th className="py-2 pr-4 font-medium">Saves</th>
                  <th className="py-2 pr-4 font-medium">Posts/wk</th>
                </tr>
              </thead>
              <tbody>
                {snapshots.map((s) => (
                  <tr key={s.id} className="border-b border-hairline last:border-0">
                    <td className="py-2 pr-4">{formatDate(s.recordedAt)}</td>
                    <td className="py-2 pr-4">{formatNumber(s.followerCount)}</td>
                    <td className="py-2 pr-4">{formatNumber(s.avgReelReach)}</td>
                    <td className="py-2 pr-4">{formatNumber(s.avgLikes)}</td>
                    <td className="py-2 pr-4">{formatNumber(s.avgSaves)}</td>
                    <td className="py-2 pr-4">{s.postsPerWeek ?? "-"}</td>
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
