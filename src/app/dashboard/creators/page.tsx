import Link from "next/link";
import { requireUser } from "@/lib/authz";
import { db } from "@/lib/db";
import { formatNumber } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata = { title: "Creator profiles" };

export default async function CreatorsPage() {
  const user = await requireUser();
  const profiles = await db.creatorProfile.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { audits: true, posts: true } } },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight">Creator profiles</h1>
        <Link href="/dashboard/creators/new" className={buttonVariants()}>
          New profile
        </Link>
      </div>

      {profiles.length === 0 ? (
        <EmptyState
          title="No creator profiles yet"
          description="A creator profile holds your handle, niche, audience and imported Instagram data."
          actionHref="/dashboard/creators/new"
          actionLabel="Create your first profile"
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {profiles.map((p) => (
            <Link key={p.id} href={`/dashboard/creators/${p.id}`}>
              <Card className="h-full transition-colors hover:border-brand">
                <CardHeader>
                  <CardTitle>@{p.handle}</CardTitle>
                  <CardDescription>
                    {p.niche.replace(/_/g, " ").toLowerCase()} · {formatNumber(p.currentFollowerCount)} followers
                  </CardDescription>
                </CardHeader>
                <CardContent className="text-xs text-ink-muted">
                  {p._count.posts} posts imported · {p._count.audits} audits
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
