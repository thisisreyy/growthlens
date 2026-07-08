import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { SignOutButton } from "@/components/dashboard/sign-out-button";

const nav = [
  { href: "/dashboard", label: "Overview" },
  { href: "/dashboard/creators", label: "Creator profiles" },
  { href: "/dashboard/studio", label: "AI Studio" },
  { href: "/dashboard/billing", label: "Billing" },
];

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-20 border-b border-hairline bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between px-6">
          <div className="flex items-center gap-6">
            <Link href="/dashboard" className="text-base font-bold tracking-tight">
              Growth<span className="text-brand">Lens</span>
            </Link>
            <nav className="hidden items-center gap-1 sm:flex">
              {nav.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="rounded-lg px-3 py-1.5 text-sm text-ink-secondary hover:bg-brand-soft hover:text-foreground"
                >
                  {item.label}
                </Link>
              ))}
              {session.user.role === "ADMIN" ? (
                <Link
                  href="/admin"
                  className="rounded-lg px-3 py-1.5 text-sm text-ink-secondary hover:bg-brand-soft hover:text-foreground"
                >
                  Admin
                </Link>
              ) : null}
            </nav>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden text-xs text-ink-muted sm:inline">{session.user.email}</span>
            <SignOutButton />
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-8">{children}</main>
    </div>
  );
}
