"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";

export function DeleteProfileButton({ profileId, handle }: { profileId: string; handle: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function onDelete() {
    if (!window.confirm(`Delete @${handle} and all of its data? This cannot be undone.`)) return;
    setBusy(true);
    const res = await fetch(`/api/creator-profiles/${profileId}`, { method: "DELETE" });
    setBusy(false);
    if (res.ok) {
      router.push("/dashboard/creators");
      router.refresh();
    }
  }

  return (
    <Button variant="danger" size="sm" onClick={onDelete} disabled={busy}>
      {busy ? "Deleting…" : "Delete profile"}
    </Button>
  );
}
