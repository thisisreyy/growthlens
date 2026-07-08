"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input, Label, Select } from "@/components/ui/input";
import { studioAssetTypeEnum, contentTypeEnum } from "@/lib/validation";

type ProfileOption = { id: string; handle: string };
type Output = { title: string; primary: string; variations: string[]; usageTips: string[] };

export function StudioForm({
  profiles,
  initialProfileId,
}: {
  profiles: ProfileOption[];
  initialProfileId?: string;
}) {
  const [profileId, setProfileId] = useState(initialProfileId ?? profiles[0]?.id ?? "");
  const [assetType, setAssetType] = useState("REEL_HOOKS");
  const [topic, setTopic] = useState("");
  const [goal, setGoal] = useState("");
  const [tone, setTone] = useState("");
  const [format, setFormat] = useState("");
  const [output, setOutput] = useState<Output | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function generate() {
    if (!topic.trim()) {
      setError("Enter a topic.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/studio/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": crypto.randomUUID(),
        },
        body: JSON.stringify({
          creatorProfileId: profileId,
          assetType,
          topic: topic.trim(),
          goal: goal.trim() || undefined,
          tone: tone.trim() || undefined,
          format: format || undefined,
          platform: "Instagram",
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error?.message ?? "Generation failed. Please try again.");
        return;
      }
      setOutput(data.output);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Generate a content asset</CardTitle>
          <CardDescription>Hooks, scripts, captions, carousels, story ideas and AI prompts</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <Label htmlFor="profile">Creator profile</Label>
            <Select id="profile" value={profileId} onChange={(e) => setProfileId(e.target.value)}>
              {profiles.map((p) => (
                <option key={p.id} value={p.id}>
                  @{p.handle}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="assetType">Asset type</Label>
            <Select id="assetType" value={assetType} onChange={(e) => setAssetType(e.target.value)}>
              {studioAssetTypeEnum.options.map((t) => (
                <option key={t} value={t}>
                  {t.replace(/_/g, " ").toLowerCase()}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="format">Content format</Label>
            <Select id="format" value={format} onChange={(e) => setFormat(e.target.value)}>
              <option value="">Any</option>
              {contentTypeEnum.options.map((t) => (
                <option key={t} value={t}>
                  {t.replace(/_/g, " ").toLowerCase()}
                </option>
              ))}
            </Select>
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <Label htmlFor="topic">Topic *</Label>
            <Input
              id="topic"
              placeholder="e.g. student budgeting hacks for freshers week"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="goal">Content goal</Label>
            <Input id="goal" placeholder="increase saves and shares" value={goal} onChange={(e) => setGoal(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="tone">Tone</Label>
            <Input id="tone" placeholder="funny and direct" value={tone} onChange={(e) => setTone(e.target.value)} />
          </div>
          <div className="flex items-end">
            <Button onClick={generate} disabled={loading || !profileId} className="w-full">
              {loading ? "Generating…" : "Generate"}
            </Button>
          </div>
          {error ? <p className="text-xs text-critical sm:col-span-2 lg:col-span-3">{error}</p> : null}
        </CardContent>
      </Card>

      {output ? (
        <Card>
          <CardHeader>
            <CardTitle>{output.title}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div className="whitespace-pre-line rounded-lg border border-hairline bg-background p-4">{output.primary}</div>
            {output.variations?.length ? (
              <div>
                <p className="mb-2 text-xs font-medium text-ink-muted">Variations</p>
                <ul className="space-y-2">
                  {output.variations.map((v, i) => (
                    <li key={i} className="whitespace-pre-line rounded-lg border border-hairline p-3">
                      {v}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            {output.usageTips?.length ? (
              <div>
                <p className="mb-1 text-xs font-medium text-ink-muted">Usage tips</p>
                <ul className="list-disc space-y-1 pl-5 text-ink-secondary">
                  {output.usageTips.map((t, i) => (
                    <li key={i}>{t}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
