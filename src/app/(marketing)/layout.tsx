import Link from "next/link";
import { auth } from "@/lib/auth";
import { buttonVariants } from "@/components/ui/button";

export default async function MarketingLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-hairline/70 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-6">
          <Link href="/" className="flex items-center gap-2 text-lg font-bold tracking-tight">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-linear-to-br from-brand to-[#7c5cff] text-[13px] text-white">
              G
            </span>
            Growth<span className="text-brand">Lens</span>
          </Link>
          <nav className="flex items-center gap-1 text-sm">
            <Link href="/pricing" className={buttonVariants({ variant: "ghost", size: "sm" })}>
              Pricing
            </Link>
            <Link href="/disclaimer" className="hidden sm:block">
              <span className={buttonVariants({ variant: "ghost", size: "sm" })}>Our promise</span>
            </Link>
            {session?.user ? (
              <Link href="/dashboard" className={buttonVariants({ size: "sm" })}>
                Dashboard
              </Link>
            ) : (
              <>
                <Link href="/login" className={buttonVariants({ variant: "ghost", size: "sm" })}>
                  Log in
                </Link>
                <Link href="/signup" className={buttonVariants({ size: "sm" })}>
                  Get started
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t border-hairline bg-surface">
        <div className="mx-auto w-full max-w-6xl px-6 py-14">
          <div className="flex flex-col gap-10 sm:flex-row sm:justify-between">
            <div className="max-w-xs">
              <p className="flex items-center gap-2 text-base font-bold tracking-tight">
                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-linear-to-br from-brand to-[#7c5cff] text-[11px] text-white">
                  G
                </span>
                Growth<span className="text-brand">Lens</span>
              </p>
              <p className="mt-3 text-xs leading-relaxed text-ink-muted">
                The AI growth strategist for Instagram creators. Analytics, estimates and recommendations, never
                guarantees of followers, revenue or reach.
              </p>
            </div>
            <div className="flex gap-16">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-ink-muted">Product</p>
                <ul className="mt-3 space-y-2 text-sm text-ink-secondary">
                  <li>
                    <Link href="/pricing" className="hover:text-foreground">
                      Pricing
                    </Link>
                  </li>
                  <li>
                    <Link href="/signup" className="hover:text-foreground">
                      Free scan
                    </Link>
                  </li>
                  <li>
                    <Link href="/login" className="hover:text-foreground">
                      Log in
                    </Link>
                  </li>
                </ul>
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-ink-muted">Legal</p>
                <ul className="mt-3 space-y-2 text-sm text-ink-secondary">
                  <li>
                    <Link href="/privacy" className="hover:text-foreground">
                      Privacy
                    </Link>
                  </li>
                  <li>
                    <Link href="/terms" className="hover:text-foreground">
                      Terms
                    </Link>
                  </li>
                  <li>
                    <Link href="/disclaimer" className="hover:text-foreground">
                      Disclaimer
                    </Link>
                  </li>
                </ul>
              </div>
            </div>
          </div>
          <p className="mt-12 border-t border-hairline pt-6 text-xs text-ink-muted">
            © {new Date().getFullYear()} GrowthLens. All rights reserved. Not affiliated with Instagram or Meta.
          </p>
        </div>
      </footer>
    </div>
  );
}
