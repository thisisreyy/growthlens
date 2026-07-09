"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

type ConnectionInfo = {
  status: string;
  username?: string;
  lastSyncedAt?: string;
} | null;

const BANNERS: Record<string, { tone: "good" | "critical"; text: string }> = {
  connected: { tone: "good", text: "Instagram connected. Your first sync is running and usually takes under a minute." },
  denied: { tone: "critical", text: "Connection cancelled on Instagram. Nothing was linked." },
  error: { tone: "critical", text: "Instagram connection failed. Please try again." },
  invalid_state: { tone: "critical", text: "The connection link expired. Please try again." },
  session_expired: { tone: "critical", text: "You were signed out during the connection. Log in and try again." },
  wrong_account: { tone: "critical", text: "That connection was started from a different GrowthLens account." },
  unavailable: { tone: "critical", text: "Instagram connection is not available right now." },
};

export function InstagramConnectCard({
  profileId,
  connection,
  banner,
  configured = true,
}: {
  profileId: string;
  connection: ConnectionInfo;
  banner?: string;
  configured?: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<"sync" | "disconnect" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const bannerInfo = banner ? BANNERS[banner] : undefined;

  async function syncNow() {
    setBusy("sync");
    setError(null);
    try {
      const res = await fetch("/api/social/instagram/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ creatorProfileId: profileId }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(data?.error?.message ?? "Could not queue the sync.");
        return;
      }
      router.refresh();
    } finally {
      setBusy(null);
    }
  }

  async function disconnect() {
    if (!window.confirm("Disconnect Instagram? The stored access token will be deleted.")) return;
    setBusy("disconnect");
    setError(null);
    await fetch(`/api/social/instagram/sync?profileId=${profileId}`, { method: "DELETE" });
    setBusy(null);
    router.refresh();
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Instagram connection</CardTitle>
        <CardDescription>
          Connect with Instagram login (official Meta API) and GrowthLens pulls your insights automatically. Works
          with Business and Creator accounts.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {bannerInfo ? (
          <p
            className={
              bannerInfo.tone === "good"
                ? "rounded-lg bg-[#e8f6e8] px-3 py-2 text-xs font-medium text-[#006300]"
                : "rounded-lg bg-critical/10 px-3 py-2 text-xs font-medium text-critical"
            }
          >
            {bannerInfo.text}
          </p>
        ) : null}

        {connection ? (
          <div className="flex flex-wrap items-center gap-3">
            <Badge
              variant={
                connection.status === "CONNECTED" ? "good" : connection.status === "SYNCING" ? "outline" : "critical"
              }
            >
              {connection.status}
            </Badge>
            <span className="text-sm font-medium">{connection.username ? `@${connection.username}` : "Instagram"}</span>
            <span className="text-xs text-ink-muted">
              {connection.status === "SYNCING"
                ? "Syncing your insights…"
                : connection.lastSyncedAt
                  ? `Last synced ${new Date(connection.lastSyncedAt).toLocaleString("en-GB")}`
                  : "Not synced yet"}
            </span>
            <span className="ml-auto flex gap-2">
              <Button size="sm" variant="secondary" onClick={syncNow} disabled={busy !== null}>
                {busy === "sync" ? "Queuing…" : "Sync now"}
              </Button>
              <Button size="sm" variant="ghost" onClick={disconnect} disabled={busy !== null}>
                Disconnect
              </Button>
            </span>
          </div>
        ) : !configured ? (
          <p className="rounded-lg bg-brand-soft px-3 py-2 text-xs leading-relaxed text-ink-secondary">
            Almost there: this server is missing its Meta app credentials. Set <code>META_APP_ID</code>,{" "}
            <code>META_APP_SECRET</code> and <code>META_REDIRECT_URI</code> (see the README&apos;s Instagram
            Connection section), then this card becomes a one-click connect.
          </p>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-ink-secondary">
              No account connected. You&apos;ll be sent to instagram.com to approve access; GrowthLens never sees your
              password.
            </p>
            <Button
              size="sm"
              onClick={() => {
                window.location.href = `/api/social/instagram/connect?profileId=${profileId}`;
              }}
            >
              Connect Instagram
            </Button>
          </div>
        )}
        {connection?.status === "EXPIRED" ? (
          <p className="text-xs text-ink-muted">
            Your Instagram session expired. Reconnect to resume syncing:{" "}
            <button
              className="font-medium text-brand hover:underline"
              onClick={() => {
                window.location.href = `/api/social/instagram/connect?profileId=${profileId}`;
              }}
            >
              reconnect now
            </button>
            .
          </p>
        ) : null}
        {error ? <p className="text-xs text-critical">{error}</p> : null}
      </CardContent>
    </Card>
  );
}
