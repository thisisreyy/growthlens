"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { FieldError, Input, Label, Select, Textarea } from "@/components/ui/input";
import { nicheEnum, contentTypeEnum } from "@/lib/validation";

const formSchema = z.object({
  handle: z
    .string()
    .min(1, "Handle is required")
    .max(30)
    .regex(/^[a-zA-Z0-9._]+$/, "Letters, numbers, dots and underscores only"),
  displayName: z.string().max(200).optional(),
  niche: nicheEnum,
  nicheOther: z.string().max(200).optional(),
  primaryContentType: z.union([contentTypeEnum, z.literal("")]).optional(),
  location: z.string().max(200).optional(),
  targetAudience: z.string().max(2000).optional(),
  brandVoice: z.string().max(200).optional(),
  bio: z.string().max(2000).optional(),
  currentFollowerCount: z.string().optional(),
  monetisationStatus: z.string().max(200).optional(),
  primaryGoal: z.string().max(2000).optional(),
  weeklyContentCapacity: z.string().optional(),
  competitorHandles: z.string().max(400).optional(),
});

type FormValues = z.infer<typeof formSchema>;

async function uploadScreenshot(file: File): Promise<string | null> {
  const presign = await fetch("/api/files/presign", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      fileName: file.name,
      contentType: file.type,
      sizeBytes: file.size,
      purpose: "PROFILE_SCREENSHOT",
    }),
  });
  if (!presign.ok) return null;
  const { uploadUrl, url } = await presign.json();
  const put = await fetch(uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": file.type },
    body: file,
  });
  return put.ok ? url : null;
}

export function CreatorProfileForm({
  profileId,
  defaults,
}: {
  profileId?: string;
  defaults?: Partial<FormValues>;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [screenshot, setScreenshot] = useState<File | null>(null);
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { niche: "LIFESTYLE", ...defaults },
  });

  async function onSubmit(values: FormValues) {
    setError(null);
    const toCount = (v: string | undefined) => {
      if (!v) return undefined;
      const n = Number(v);
      return Number.isNaN(n) || n < 0 ? undefined : Math.round(n);
    };
    const payload: Record<string, unknown> = {
      ...values,
      primaryContentType: values.primaryContentType || undefined,
      currentFollowerCount: toCount(values.currentFollowerCount),
      weeklyContentCapacity: toCount(values.weeklyContentCapacity),
      competitorHandles: values.competitorHandles
        ? values.competitorHandles
            .split(",")
            .map((h) => h.trim().replace(/^@/, ""))
            .filter(Boolean)
        : undefined,
    };

    if (screenshot) {
      const url = await uploadScreenshot(screenshot);
      if (url && !url.startsWith("r2://")) payload.profileScreenshotUrl = url;
    }

    const res = await fetch(profileId ? `/api/creator-profiles/${profileId}` : "/api/creator-profiles", {
      method: profileId ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      setError(data?.error?.message ?? "Could not save the profile.");
      return;
    }
    router.push(`/dashboard/creators/${data.profile.id}`);
    router.refresh();
  }

  return (
    <Card>
      <CardContent className="p-6">
        <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4 sm:grid-cols-2" noValidate>
          <div>
            <Label htmlFor="handle">Instagram handle *</Label>
            <Input id="handle" placeholder="yourhandle" {...form.register("handle")} />
            <FieldError message={form.formState.errors.handle?.message} />
          </div>
          <div>
            <Label htmlFor="displayName">Display name</Label>
            <Input id="displayName" {...form.register("displayName")} />
          </div>
          <div>
            <Label htmlFor="niche">Niche *</Label>
            <Select id="niche" {...form.register("niche")}>
              {nicheEnum.options.map((n) => (
                <option key={n} value={n}>
                  {n.replace(/_/g, " ").toLowerCase()}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="primaryContentType">Primary content type</Label>
            <Select id="primaryContentType" {...form.register("primaryContentType")}>
              <option value="">Not sure</option>
              {contentTypeEnum.options.map((t) => (
                <option key={t} value={t}>
                  {t.replace(/_/g, " ").toLowerCase()}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="location">Country / location</Label>
            <Input id="location" placeholder="Manchester, UK" {...form.register("location")} />
          </div>
          <div>
            <Label htmlFor="currentFollowerCount">Current follower count</Label>
            <Input id="currentFollowerCount" type="number" min={0} {...form.register("currentFollowerCount")} />
            <FieldError message={form.formState.errors.currentFollowerCount?.message} />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="targetAudience">Target audience</Label>
            <Input id="targetAudience" placeholder="UK university students" {...form.register("targetAudience")} />
          </div>
          <div>
            <Label htmlFor="brandVoice">Brand voice</Label>
            <Input id="brandVoice" placeholder="funny, chaotic, honest" {...form.register("brandVoice")} />
          </div>
          <div>
            <Label htmlFor="monetisationStatus">Monetisation status</Label>
            <Input id="monetisationStatus" placeholder="Not monetised yet" {...form.register("monetisationStatus")} />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="bio">Profile bio</Label>
            <Textarea id="bio" placeholder="Paste your Instagram bio" {...form.register("bio")} />
          </div>
          <div>
            <Label htmlFor="primaryGoal">Main goal</Label>
            <Input id="primaryGoal" placeholder="Reach 10,000 followers" {...form.register("primaryGoal")} />
          </div>
          <div>
            <Label htmlFor="weeklyContentCapacity">Weekly content capacity</Label>
            <Input id="weeklyContentCapacity" type="number" min={0} max={100} placeholder="How many pieces per week you can make" {...form.register("weeklyContentCapacity")} />
          </div>
          <div>
            <Label htmlFor="competitorHandles">Competitor handles (comma separated)</Label>
            <Input id="competitorHandles" placeholder="handle1, handle2" {...form.register("competitorHandles")} />
          </div>
          <div>
            <Label htmlFor="screenshot">Profile screenshot (optional, PNG/JPG ≤10MB)</Label>
            <Input
              id="screenshot"
              type="file"
              accept="image/png,image/jpeg"
              className="pt-2"
              onChange={(e) => setScreenshot(e.target.files?.[0] ?? null)}
            />
          </div>

          {error ? <p className="text-xs text-critical sm:col-span-2">{error}</p> : null}
          <div className="sm:col-span-2">
            <Button type="submit" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting ? "Saving…" : profileId ? "Save changes" : "Create profile"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
