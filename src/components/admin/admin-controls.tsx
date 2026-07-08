"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";

export function AdminRetryButton({ auditId }: { auditId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <Button
      size="sm"
      variant="secondary"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await fetch(`/api/audits/${auditId}/retry`, { method: "POST" });
        router.refresh();
        setBusy(false);
      }}
    >
      {busy ? "Requeuing…" : "Retry"}
    </Button>
  );
}

export function FlagToggle({ flagKey, enabled }: { flagKey: string; enabled: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <Button
      size="sm"
      variant={enabled ? "primary" : "secondary"}
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await fetch("/api/admin/flags", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ key: flagKey, enabled: !enabled }),
        });
        router.refresh();
        setBusy(false);
      }}
    >
      {enabled ? "Enabled" : "Disabled"}
    </Button>
  );
}
