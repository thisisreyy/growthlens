import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { getAllFlags } from "@/lib/flags";
import { formatDate } from "@/lib/utils";
import { AuditStatusBadge, Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { AdminRetryButton, FlagToggle } from "@/components/admin/admin-controls";

export const metadata = { title: "Admin" };

export default async function AdminPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role !== "ADMIN") redirect("/dashboard");

  const [userCount, profileCount, auditCount, users, failedAudits, recentAudits, payments, flags] =
    await Promise.all([
      db.user.count(),
      db.creatorProfile.count(),
      db.auditReport.count(),
      db.user.findMany({
        orderBy: { createdAt: "desc" },
        take: 20,
        select: {
          id: true,
          email: true,
          role: true,
          subscriptionStatus: true,
          auditCredits: true,
          createdAt: true,
          _count: { select: { creatorProfiles: true, auditReports: true } },
        },
      }),
      db.auditReport.findMany({
        where: { status: "FAILED" },
        orderBy: { updatedAt: "desc" },
        take: 20,
        include: { user: { select: { email: true } }, creatorProfile: { select: { handle: true } } },
      }),
      db.auditReport.findMany({
        orderBy: { createdAt: "desc" },
        take: 10,
        include: { creatorProfile: { select: { handle: true } } },
      }),
      db.payment.findMany({
        orderBy: { createdAt: "desc" },
        take: 20,
        include: { user: { select: { email: true } } },
      }),
      getAllFlags(),
    ]);

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-6 py-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight">Admin</h1>
        <Link href="/dashboard" className="text-sm text-brand hover:underline">
          Back to dashboard
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {(
          [
            ["Users", userCount],
            ["Creator profiles", profileCount],
            ["Audit reports", auditCount],
          ] as const
        ).map(([label, value]) => (
          <Card key={label}>
            <CardContent className="p-5">
              <p className="text-xs text-ink-muted">{label}</p>
              <p className="text-3xl font-bold">{value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Feature flags</CardTitle>
          <CardDescription>DB value overrides the environment default</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {flags.map((f) => (
            <div key={f.key} className="flex items-center justify-between gap-4 text-sm">
              <span>
                {f.key} <span className="text-xs text-ink-muted">({f.source})</span>
              </span>
              <FlagToggle flagKey={f.key} enabled={f.enabled} />
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Failed audit jobs</CardTitle>
        </CardHeader>
        <CardContent>
          {failedAudits.length === 0 ? (
            <p className="text-sm text-ink-muted">No failed audits. 🎉</p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-hairline text-xs text-ink-muted">
                  <th className="py-2 pr-4 font-medium">Audit</th>
                  <th className="py-2 pr-4 font-medium">User</th>
                  <th className="py-2 pr-4 font-medium">Error</th>
                  <th className="py-2 font-medium" />
                </tr>
              </thead>
              <tbody>
                {failedAudits.map((a) => (
                  <tr key={a.id} className="border-b border-hairline align-top last:border-0">
                    <td className="py-2 pr-4">
                      <Link href={`/dashboard/audits/${a.id}`} className="text-brand hover:underline">
                        @{a.creatorProfile.handle}
                      </Link>
                      <p className="text-xs text-ink-muted">{formatDate(a.updatedAt)}</p>
                    </td>
                    <td className="py-2 pr-4 text-xs">{a.user.email}</td>
                    <td className="max-w-sm py-2 pr-4 text-xs text-ink-muted">
                      {a.errorMessage?.slice(0, 160) ?? "-"}
                    </td>
                    <td className="py-2 text-right">
                      <AdminRetryButton auditId={a.id} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Recent users</CardTitle>
          </CardHeader>
          <CardContent>
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-hairline text-xs text-ink-muted">
                  <th className="py-2 pr-4 font-medium">Email</th>
                  <th className="py-2 pr-4 font-medium">Sub</th>
                  <th className="py-2 pr-4 font-medium">Profiles</th>
                  <th className="py-2 font-medium">Audits</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} className="border-b border-hairline last:border-0">
                    <td className="max-w-48 truncate py-2 pr-4">
                      {u.email}
                      {u.role === "ADMIN" ? <Badge className="ml-2">admin</Badge> : null}
                    </td>
                    <td className="py-2 pr-4 text-xs">{u.subscriptionStatus}</td>
                    <td className="py-2 pr-4">{u._count.creatorProfiles}</td>
                    <td className="py-2">{u._count.auditReports}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent payments</CardTitle>
          </CardHeader>
          <CardContent>
            {payments.length === 0 ? (
              <p className="text-sm text-ink-muted">No payments yet.</p>
            ) : (
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-hairline text-xs text-ink-muted">
                    <th className="py-2 pr-4 font-medium">User</th>
                    <th className="py-2 pr-4 font-medium">Product</th>
                    <th className="py-2 pr-4 font-medium">Amount</th>
                    <th className="py-2 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((p) => (
                    <tr key={p.id} className="border-b border-hairline last:border-0">
                      <td className="max-w-40 truncate py-2 pr-4 text-xs">{p.user.email}</td>
                      <td className="py-2 pr-4 text-xs">{p.productKey}</td>
                      <td className="py-2 pr-4 text-xs">
                        {(p.amount / 100).toLocaleString("en-GB", {
                          style: "currency",
                          currency: p.currency.toUpperCase(),
                        })}
                      </td>
                      <td className="py-2">
                        <Badge variant={p.status === "PAID" ? "good" : p.status === "PENDING" ? "outline" : "critical"}>
                          {p.status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent audits</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="divide-y divide-hairline text-sm">
            {recentAudits.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-3 py-2">
                <Link href={`/dashboard/audits/${a.id}`} className="hover:text-brand">
                  @{a.creatorProfile.handle} · {formatDate(a.createdAt)}
                </Link>
                <AuditStatusBadge status={a.status} />
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
