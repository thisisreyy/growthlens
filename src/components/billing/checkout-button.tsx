"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";

/**
 * Starts a Stripe checkout for the given product. Sends a fresh UUID
 * Idempotency-Key per click; unauthenticated users are sent to signup.
 */
export function CheckoutButton({
  productKey,
  label,
  variant = "primary",
}: {
  productKey: "FULL_AUDIT" | "STRATEGY" | "MONTHLY_PRO";
  label: string;
  variant?: "primary" | "secondary";
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function startCheckout() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/billing/create-checkout-session", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": crypto.randomUUID(),
        },
        body: JSON.stringify({ productKey }),
      });
      if (res.status === 401) {
        router.push("/signup");
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message ?? "Could not start checkout.");
        return;
      }
      window.location.href = data.url;
    } catch {
      setError("Could not start checkout. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex w-full flex-col gap-2">
      <Button onClick={startCheckout} disabled={loading} variant={variant} className="w-full">
        {loading ? "Redirecting…" : label}
      </Button>
      {error ? <p className="text-xs text-critical">{error}</p> : null}
    </div>
  );
}
