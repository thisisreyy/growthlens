import Link from "next/link";
import { requireUser } from "@/lib/authz";
import { db } from "@/lib/db";
import { startOfMonthUtc, USAGE } from "@/lib/entitlements";
import { PLANS } from "@/lib/plans";
import { formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { PortalButton } from "@/components/billing/portal-button";

export const metadata = { title: "Billing" };

export default async function BillingPage() {
  const user = await requireUser();
  const dbUser = await db.user.findUniqueOrThrow({ where: { id: user.id } });
  const payments = await db.payment.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 20,
  });

  const since = startOfMonthUtc();
  const [subAuditsUsed, studioSubUsed, studioFreeUsed, freeScansUsed] = await Promise.all([
    db.usageEvent.count({ where: { userId: user.id, eventType: USAGE.AUDIT_SUBSCRIPTION, createdAt: { gte: since } } }),
    db.usageEvent.count({ where: { userId: user.id, eventType: USAGE.STUDIO_SUBSCRIPTION, createdAt: { gte: since } } }),
    db.usageEvent.count({ where: { userId: user.id, eventType: USAGE.STUDIO_FREE, createdAt: { gte: since } } }),
    db.usageEvent.count({ where: { userId: user.id, eventType: USAGE.FREE_SCAN, createdAt: { gte: since } } }),
  ]);

  const subscribed = dbUser.subscriptionStatus === "ACTIVE" || dbUser.subscriptionStatus === "TRIALING";

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">Billing</h1>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Your plan</CardTitle>
            <CardDescription>Subscription status and remaining allowances</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p className="flex items-center gap-2">
              <span className="text-ink-muted">Subscription:</span>
              <Badge variant={subscribed ? "good" : "outline"}>{dbUser.subscriptionStatus}</Badge>
            </p>
            {subscribed ? (
              <>
                <p>
                  <span className="text-ink-muted">Audits this month:</span> {subAuditsUsed} / {PLANS.MONTHLY_PRO.auditsPerMonth}
                </p>
                <p>
                  <span className="text-ink-muted">Studio generations this month:</span> {studioSubUsed} /{" "}
                  {PLANS.MONTHLY_PRO.studioGenerationsPerMonth}
                </p>
              </>
            ) : (
              <>
                <p>
                  <span className="text-ink-muted">Free scans this month:</span> {freeScansUsed} / {PLANS.FREE.freeScansPerMonth}
                </p>
                <p>
                  <span className="text-ink-muted">Free studio generations this month:</span> {studioFreeUsed} /{" "}
                  {PLANS.FREE.studioGenerationsPerMonth}
                </p>
              </>
            )}
            <p>
              <span className="text-ink-muted">One-off audit credits:</span> {dbUser.auditCredits}
            </p>
            <p>
              <span className="text-ink-muted">One-off studio credits:</span> {dbUser.studioCredits}
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              {dbUser.stripeCustomerId ? <PortalButton /> : null}
              <Link href="/pricing" className={buttonVariants({ size: "md" })}>
                {subscribed ? "View plans" : "Upgrade"}
              </Link>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Payment history</CardTitle>
          </CardHeader>
          <CardContent>
            {payments.length === 0 ? (
              <p className="text-sm text-ink-muted">No payments yet.</p>
            ) : (
              <ul className="divide-y divide-hairline text-sm">
                {payments.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-3 py-2">
                    <span>{p.productKey.replace(/_/g, " ").toLowerCase()}</span>
                    <span className="text-xs text-ink-muted">{formatDate(p.createdAt)}</span>
                    <span className="text-xs">
                      {(p.amount / 100).toLocaleString("en-GB", { style: "currency", currency: p.currency.toUpperCase() })}
                    </span>
                    <Badge variant={p.status === "PAID" ? "good" : p.status === "PENDING" ? "outline" : "critical"}>
                      {p.status}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
