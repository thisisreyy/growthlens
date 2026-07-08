import { notFound } from "next/navigation";
import { requireUser } from "@/lib/authz";
import { db } from "@/lib/db";
import { formatNumber } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { DeletePostButton, PostForm } from "@/components/creators/post-form";

export const metadata = { title: "Posts" };

export default async function PostsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const profile = await db.creatorProfile.findFirst({ where: { id, userId: user.id } });
  if (!profile) notFound();

  const posts = await db.contentPerformance.findMany({
    where: { creatorProfileId: id },
    orderBy: [{ isTopPerformer: "desc" }, { createdAt: "desc" }],
    take: 50,
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold">Add post performance</h2>
        <p className="text-sm text-ink-muted">
          Add your 5 best and 5 worst posts/Reels — pattern analysis in audits comes from these.
        </p>
      </div>
      <PostForm profileId={id} />

      {posts.length === 0 ? (
        <EmptyState
          title="No posts yet"
          description="Add your top and bottom performing posts so audits can find your content patterns."
        />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Imported posts</CardTitle>
            <CardDescription>{posts.length} posts</CardDescription>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-hairline text-xs text-ink-muted">
                  <th className="py-2 pr-4 font-medium">Hook / caption</th>
                  <th className="py-2 pr-4 font-medium">Type</th>
                  <th className="py-2 pr-4 font-medium">Reach</th>
                  <th className="py-2 pr-4 font-medium">Saves</th>
                  <th className="py-2 pr-4 font-medium">Shares</th>
                  <th className="py-2 pr-4 font-medium">Bucket</th>
                  <th className="py-2 font-medium" />
                </tr>
              </thead>
              <tbody>
                {posts.map((p) => (
                  <tr key={p.id} className="border-b border-hairline last:border-0">
                    <td className="max-w-xs truncate py-2 pr-4">{p.hook ?? p.caption ?? "—"}</td>
                    <td className="py-2 pr-4 text-xs">{p.contentType}</td>
                    <td className="py-2 pr-4">{formatNumber(p.reach)}</td>
                    <td className="py-2 pr-4">{formatNumber(p.saves)}</td>
                    <td className="py-2 pr-4">{formatNumber(p.shares)}</td>
                    <td className="py-2 pr-4">
                      {p.isTopPerformer ? (
                        <Badge variant="good">Top</Badge>
                      ) : p.isBottomPerformer ? (
                        <Badge variant="critical">Bottom</Badge>
                      ) : (
                        <span className="text-xs text-ink-muted">—</span>
                      )}
                    </td>
                    <td className="py-2 text-right">
                      <DeletePostButton postId={p.id} />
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
