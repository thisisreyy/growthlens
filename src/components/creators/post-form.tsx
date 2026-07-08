"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { contentTypeEnum } from "@/lib/validation";

type FormValues = {
  contentType: string;
  postedAt: string;
  hook: string;
  caption: string;
  topicPillar: string;
  reach: string;
  impressions: string;
  likes: string;
  comments: string;
  saves: string;
  shares: string;
  followerGain: string;
  performer: "top" | "bottom" | "";
};

export function PostForm({ profileId }: { profileId: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const form = useForm<FormValues>({ defaultValues: { contentType: "REEL", performer: "" } });

  async function onSubmit(values: FormValues) {
    setError(null);
    const num = (v: string) => (v === "" ? undefined : Number(v));
    const payload = {
      contentType: values.contentType,
      postedAt: values.postedAt || undefined,
      hook: values.hook || undefined,
      caption: values.caption || undefined,
      topicPillar: values.topicPillar || undefined,
      reach: num(values.reach),
      impressions: num(values.impressions),
      likes: num(values.likes),
      comments: num(values.comments),
      saves: num(values.saves),
      shares: num(values.shares),
      followerGain: num(values.followerGain),
      isTopPerformer: values.performer === "top",
      isBottomPerformer: values.performer === "bottom",
    };
    const res = await fetch(`/api/creator-profiles/${profileId}/posts`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => null);
      setError(data?.error?.message ?? "Could not save the post.");
      return;
    }
    form.reset({ contentType: values.contentType, performer: values.performer });
    router.refresh();
  }

  return (
    <Card>
      <CardContent className="p-6">
        <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4 sm:grid-cols-3">
          <div>
            <Label htmlFor="contentType">Content type</Label>
            <Select id="contentType" {...form.register("contentType")}>
              {contentTypeEnum.options.map((t) => (
                <option key={t} value={t}>
                  {t.replace(/_/g, " ").toLowerCase()}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="postedAt">Post date</Label>
            <Input id="postedAt" type="date" {...form.register("postedAt")} />
          </div>
          <div>
            <Label htmlFor="performer">Performance bucket</Label>
            <Select id="performer" {...form.register("performer")}>
              <option value="">Neither</option>
              <option value="top">Top performer</option>
              <option value="bottom">Bottom performer</option>
            </Select>
          </div>
          <div className="sm:col-span-3">
            <Label htmlFor="hook">Hook / opening line</Label>
            <Input id="hook" {...form.register("hook")} />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="caption">Caption</Label>
            <Textarea id="caption" className="min-h-16" {...form.register("caption")} />
          </div>
          <div>
            <Label htmlFor="topicPillar">Topic / pillar</Label>
            <Input id="topicPillar" {...form.register("topicPillar")} />
          </div>
          {(
            [
              ["reach", "Reach"],
              ["impressions", "Impressions"],
              ["likes", "Likes"],
              ["comments", "Comments"],
              ["saves", "Saves"],
              ["shares", "Shares"],
            ] as const
          ).map(([name, label]) => (
            <div key={name}>
              <Label htmlFor={name}>{label}</Label>
              <Input id={name} type="number" min={0} {...form.register(name)} />
            </div>
          ))}
          <div>
            <Label htmlFor="followerGain">Follower gain</Label>
            <Input id="followerGain" type="number" {...form.register("followerGain")} />
          </div>
          {error ? <p className="text-xs text-critical sm:col-span-3">{error}</p> : null}
          <div className="sm:col-span-3">
            <Button type="submit" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting ? "Saving…" : "Add post"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

export function DeletePostButton({ postId }: { postId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <Button
      variant="ghost"
      size="sm"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await fetch(`/api/posts/${postId}`, { method: "DELETE" });
        router.refresh();
      }}
    >
      Delete
    </Button>
  );
}
