import { requireUser } from "@/lib/authz";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { StudioForm } from "@/components/studio/studio-form";

export const metadata = { title: "AI Studio" };

export default async function StudioPage({
  searchParams,
}: {
  searchParams: Promise<{ profile?: string }>;
}) {
  const { profile: profileParam } = await searchParams;
  const user = await requireUser();
  const profiles = await db.creatorProfile.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    select: { id: true, handle: true },
  });

  if (profiles.length === 0) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold tracking-tight">AI Studio</h1>
        <EmptyState
          title="No creator profiles yet"
          description="AI Studio writes assets in your niche and brand voice - create a creator profile first."
          actionHref="/dashboard/creators/new"
          actionLabel="Create creator profile"
        />
      </div>
    );
  }

  const recentAssets = await db.studioAsset.findMany({
    where: { creatorProfile: { userId: user.id } },
    orderBy: { createdAt: "desc" },
    take: 8,
    include: { creatorProfile: { select: { handle: true } } },
  });

  const initialProfileId = profiles.find((p) => p.id === profileParam)?.id;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">AI Studio</h1>
      <StudioForm profiles={profiles} initialProfileId={initialProfileId} />

      {recentAssets.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>Recent generations</CardTitle>
            <CardDescription>Your latest studio assets</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="divide-y divide-hairline text-sm">
              {recentAssets.map((a) => {
                const output = a.output as { title?: string } | null;
                return (
                  <li key={a.id} className="flex items-center justify-between gap-4 py-2">
                    <span className="truncate">{output?.title ?? a.assetType.replace(/_/g, " ").toLowerCase()}</span>
                    <span className="shrink-0 text-xs text-ink-muted">
                      @{a.creatorProfile.handle} · {formatDate(a.createdAt)}
                    </span>
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
