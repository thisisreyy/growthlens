import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/authz";
import { db } from "@/lib/db";
import { formatNumber } from "@/lib/utils";

const tabs = [
  { segment: "", label: "Overview" },
  { segment: "/metrics", label: "Metrics" },
  { segment: "/posts", label: "Posts" },
  { segment: "/goals", label: "Goals" },
  { segment: "/audits", label: "Audits" },
  { segment: "/settings", label: "Settings" },
];

export default async function CreatorLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireUser();
  const profile = await db.creatorProfile.findFirst({ where: { id, userId: user.id } });
  if (!profile) notFound();

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs text-ink-muted">
          <Link href="/dashboard/creators" className="hover:text-foreground">
            Creator profiles
          </Link>{" "}
          /
        </p>
        <div className="mt-1 flex flex-wrap items-baseline gap-3">
          <h1 className="text-2xl font-bold tracking-tight">@{profile.handle}</h1>
          <span className="text-sm text-ink-muted">
            {profile.niche.replace(/_/g, " ").toLowerCase()} · {formatNumber(profile.currentFollowerCount)} followers
          </span>
        </div>
      </div>

      <nav className="flex flex-wrap gap-1 border-b border-hairline">
        {tabs.map((t) => (
          <Link
            key={t.segment}
            href={`/dashboard/creators/${id}${t.segment}`}
            className="rounded-t-lg px-3 py-2 text-sm text-ink-secondary hover:bg-brand-soft hover:text-foreground"
          >
            {t.label}
          </Link>
        ))}
        <Link
          href={`/dashboard/studio?profile=${id}`}
          className="rounded-t-lg px-3 py-2 text-sm text-ink-secondary hover:bg-brand-soft hover:text-foreground"
        >
          AI Studio
        </Link>
      </nav>

      {children}
    </div>
  );
}
