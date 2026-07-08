"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";

const fields: { name: string; label: string; step?: string }[] = [
  { name: "followerCount", label: "Current follower count" },
  { name: "followerCount30dAgo", label: "Followers 30 days ago" },
  { name: "followerCount90dAgo", label: "Followers 90 days ago" },
  { name: "avgReelReach", label: "Average Reel reach" },
  { name: "avgPostReach", label: "Average post reach" },
  { name: "avgStoryViews", label: "Average story views" },
  { name: "avgLikes", label: "Average likes" },
  { name: "avgComments", label: "Average comments" },
  { name: "avgShares", label: "Average shares" },
  { name: "avgSaves", label: "Average saves" },
  { name: "postsPerWeek", label: "Posts per week", step: "0.5" },
  { name: "reelsPerWeek", label: "Reels per week", step: "0.5" },
  { name: "carouselsPerWeek", label: "Carousels per week", step: "0.5" },
  { name: "storiesPerWeek", label: "Stories per week", step: "0.5" },
  { name: "profileVisits30d", label: "Profile visits (30 days)" },
  { name: "websiteClicks30d", label: "Website clicks (30 days)" },
  { name: "accountsReached30d", label: "Accounts reached (30 days)" },
  { name: "accountsEngaged30d", label: "Accounts engaged (30 days)" },
];

type FormValues = Record<string, string>;

export function MetricsForm({ profileId }: { profileId: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const form = useForm<FormValues>();

  async function onSubmit(values: FormValues) {
    setError(null);
    const payload: Record<string, number> = {};
    for (const [key, value] of Object.entries(values)) {
      if (value !== "" && value !== undefined && value !== null) {
        const n = Number(value);
        if (Number.isNaN(n) || n < 0) {
          setError("All metrics must be non-negative numbers.");
          return;
        }
        payload[key] = n;
      }
    }
    if (Object.keys(payload).length === 0) {
      setError("Enter at least one metric.");
      return;
    }
    const res = await fetch(`/api/creator-profiles/${profileId}/metrics`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => null);
      setError(data?.error?.message ?? "Could not save the snapshot.");
      return;
    }
    form.reset();
    router.refresh();
  }

  return (
    <Card>
      <CardContent className="p-6">
        <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4 sm:grid-cols-3">
          {fields.map((f) => (
            <div key={f.name}>
              <Label htmlFor={f.name}>{f.label}</Label>
              <Input id={f.name} type="number" min={0} step={f.step ?? "1"} {...form.register(f.name)} />
            </div>
          ))}
          {error ? <p className="text-xs text-critical sm:col-span-3">{error}</p> : null}
          <div className="sm:col-span-3">
            <Button type="submit" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting ? "Saving…" : "Save snapshot"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
