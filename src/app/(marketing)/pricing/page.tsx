import type { Metadata } from "next";
import Link from "next/link";
import { CheckoutButton } from "@/components/billing/checkout-button";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

export const metadata: Metadata = { title: "Pricing" };

function Feature({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-2 text-sm text-ink-secondary">
      <span aria-hidden className="mt-0.5 text-good">
        ✓
      </span>
      {children}
    </li>
  );
}

export default function PricingPage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-16">
      <div className="mb-12 text-center">
        <h1 className="text-3xl font-bold tracking-tight">Pricing</h1>
        <p className="mt-2 text-sm text-ink-secondary">
          Start free. Upgrade when you want the full diagnosis. Prices are set at checkout.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-4">
        <Card className="flex flex-col">
          <CardHeader>
            <CardTitle>Free scan</CardTitle>
            <CardDescription>A taste of your account health</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-1 flex-col gap-4">
            <ul className="flex-1 space-y-2">
              <Feature>1 account scan per month</Feature>
              <Feature>Headline scores</Feature>
              <Feature>Biggest bottleneck</Feature>
              <Feature>5 AI Studio generations / month</Feature>
            </ul>
            <Link href="/signup" className={buttonVariants({ variant: "secondary" })}>
              Start free
            </Link>
          </CardContent>
        </Card>

        <Card className="flex flex-col">
          <CardHeader>
            <CardTitle>Full audit</CardTitle>
            <CardDescription>One-off deep dive</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-1 flex-col gap-4">
            <ul className="flex-1 space-y-2">
              <Feature>Complete AI growth audit</Feature>
              <Feature>Timeline with 3 scenarios</Feature>
              <Feature>14-day content plan</Feature>
              <Feature>PDF export</Feature>
              <Feature>20 AI Studio generations</Feature>
            </ul>
            <CheckoutButton productKey="FULL_AUDIT" label="Buy full audit" variant="secondary" />
          </CardContent>
        </Card>

        <Card className="relative flex flex-col border-brand">
          <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-brand px-3 py-0.5 text-[11px] font-medium text-white">
            Most popular
          </span>
          <CardHeader>
            <CardTitle>Audit + 30-day strategy</CardTitle>
            <CardDescription>Audit plus a month of direction</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-1 flex-col gap-4">
            <ul className="flex-1 space-y-2">
              <Feature>Everything in Full audit</Feature>
              <Feature>30-day strategy focus</Feature>
              <Feature>50 AI Studio generations</Feature>
            </ul>
            <CheckoutButton productKey="STRATEGY" label="Buy audit + strategy" />
          </CardContent>
        </Card>

        <Card className="flex flex-col">
          <CardHeader>
            <CardTitle>Monthly Growth OS</CardTitle>
            <CardDescription>Recurring reports, always on</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-1 flex-col gap-4">
            <ul className="flex-1 space-y-2">
              <Feature>4 audits every month</Feature>
              <Feature>200 AI Studio generations / month</Feature>
              <Feature>Track score changes over time</Feature>
              <Feature>Cancel any time</Feature>
            </ul>
            <CheckoutButton productKey="MONTHLY_PRO" label="Subscribe" variant="secondary" />
          </CardContent>
        </Card>
      </div>

      <p className="mt-10 text-center text-xs text-ink-muted">
        GrowthLens provides analytics, estimates and content recommendations. It does not guarantee follower growth,
        revenue, brand deals, platform reach, or account performance.
      </p>
    </div>
  );
}
