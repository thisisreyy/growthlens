import { CreatorProfileForm } from "@/components/creators/creator-profile-form";

export const metadata = { title: "New creator profile" };

export default function NewCreatorPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">New creator profile</h1>
        <p className="mt-1 text-sm text-ink-muted">
          This profile holds your imported Instagram data, goals and audits.
        </p>
      </div>
      <CreatorProfileForm />
    </div>
  );
}
