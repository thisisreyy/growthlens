"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

/** Polls the audit status endpoint and refreshes the page when it settles. */
export function AuditProgress({ auditId, status }: { auditId: string; status: string }) {
  const router = useRouter();
  const [current, setCurrent] = useState(status);

  useEffect(() => {
    const timer = setInterval(async () => {
      try {
        const res = await fetch(`/api/audits/${auditId}/status`);
        if (!res.ok) return;
        const data = await res.json();
        setCurrent(data.status);
        if (data.status === "COMPLETED" || data.status === "FAILED") {
          clearInterval(timer);
          router.refresh();
        }
      } catch {
        // transient network error — keep polling
      }
    }, 3000);
    return () => clearInterval(timer);
  }, [auditId, router]);

  return (
    <Card>
      <CardContent className="flex flex-col items-center gap-3 p-12 text-center">
        <span className="h-8 w-8 animate-spin rounded-full border-2 border-hairline border-t-brand" aria-hidden />
        <p className="text-sm font-semibold">
          {current === "QUEUED" ? "Your audit is queued…" : "Analysing your account…"}
        </p>
        <p className="max-w-md text-xs text-ink-muted">
          We&apos;re computing your metrics, running the AI diagnosis and building your content plan. This usually
          takes under two minutes — you&apos;ll also get an email when it&apos;s ready.
        </p>
      </CardContent>
    </Card>
  );
}

export function RetryAuditButton({ auditId }: { auditId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <Button
      size="sm"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await fetch(`/api/audits/${auditId}/retry`, { method: "POST" });
        router.refresh();
        setBusy(false);
      }}
    >
      {busy ? "Requeuing…" : "Retry audit"}
    </Button>
  );
}
