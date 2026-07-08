"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Label, Select } from "@/components/ui/input";

type GoalOption = { id: string; label: string };

export function GenerateAuditForm({
  profileId,
  goals,
  hasMetrics,
}: {
  profileId: string;
  goals: GoalOption[];
  hasMetrics: boolean;
}) {
  const router = useRouter();
  const [goalId, setGoalId] = useState(goals[0]?.id ?? "");
  const [auditType, setAuditType] = useState<"FULL_AUDIT" | "FREE_SCAN">("FULL_AUDIT");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function generate() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/creator-profiles/${profileId}/audits`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": crypto.randomUUID(),
        },
        body: JSON.stringify({
          auditType,
          growthGoalId: goalId || undefined,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error?.message ?? "Could not queue the audit.");
        return;
      }
      router.push(`/dashboard/audits/${data.auditId}`);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Generate a new audit</CardTitle>
        <CardDescription>
          Runs in the background - you&apos;ll get an email when it&apos;s ready.
          {!hasMetrics ? " Tip: add a metrics snapshot first for a much stronger report." : ""}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap items-end gap-4">
        <div className="min-w-48">
          <Label htmlFor="auditType">Audit type</Label>
          <Select id="auditType" value={auditType} onChange={(e) => setAuditType(e.target.value as typeof auditType)}>
            <option value="FULL_AUDIT">Full audit (paid / subscription)</option>
            <option value="FREE_SCAN">Free scan (1 per month)</option>
          </Select>
        </div>
        <div className="min-w-56 flex-1">
          <Label htmlFor="goal">Goal</Label>
          <Select id="goal" value={goalId} onChange={(e) => setGoalId(e.target.value)}>
            {goals.length === 0 ? <option value="">No goal set</option> : null}
            {goals.map((g) => (
              <option key={g.id} value={g.id}>
                {g.label}
              </option>
            ))}
          </Select>
        </div>
        <Button onClick={generate} disabled={loading}>
          {loading ? "Queuing…" : "Generate audit"}
        </Button>
        {error ? <p className="w-full text-xs text-critical">{error}</p> : null}
      </CardContent>
    </Card>
  );
}
