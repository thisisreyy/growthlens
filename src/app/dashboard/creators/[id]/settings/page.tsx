import { notFound } from "next/navigation";
import { requireUser } from "@/lib/authz";
import { db } from "@/lib/db";
import { CreatorProfileForm } from "@/components/creators/creator-profile-form";
import { DeleteProfileButton } from "@/components/creators/delete-profile-button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

export const metadata = { title: "Profile settings" };

export default async function CreatorSettingsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const profile = await db.creatorProfile.findFirst({ where: { id, userId: user.id } });
  if (!profile) notFound();

  return (
    <div className="space-y-6">
      <CreatorProfileForm
        profileId={profile.id}
        defaults={{
          handle: profile.handle,
          displayName: profile.displayName ?? undefined,
          niche: profile.niche,
          nicheOther: profile.nicheOther ?? undefined,
          primaryContentType: profile.primaryContentType ?? "",
          location: profile.location ?? undefined,
          targetAudience: profile.targetAudience ?? undefined,
          brandVoice: profile.brandVoice ?? undefined,
          bio: profile.bio ?? undefined,
          currentFollowerCount:
            profile.currentFollowerCount != null ? String(profile.currentFollowerCount) : undefined,
          monetisationStatus: profile.monetisationStatus ?? undefined,
          primaryGoal: profile.primaryGoal ?? undefined,
          weeklyContentCapacity:
            profile.weeklyContentCapacity != null ? String(profile.weeklyContentCapacity) : undefined,
          competitorHandles: profile.competitorHandles.join(", ") || undefined,
        }}
      />

      <Card className="border-critical/40">
        <CardHeader>
          <CardTitle>Danger zone</CardTitle>
          <CardDescription>
            Deleting this profile permanently removes its metrics, posts, goals and audits.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <DeleteProfileButton profileId={profile.id} handle={profile.handle} />
        </CardContent>
      </Card>
    </div>
  );
}
