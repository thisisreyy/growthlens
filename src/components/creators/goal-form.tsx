"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { FieldError, Input, Label, Select } from "@/components/ui/input";
import { contentTypeEnum, goalTypeEnum } from "@/lib/validation";

type FormValues = {
  goalType: string;
  currentValue: string;
  targetValue: string;
  targetDate: string;
  priority: string;
  weeklyCapacity: string;
  preferredFormats: string[];
};

export function GoalForm({ profileId }: { profileId: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const form = useForm<FormValues>({
    defaultValues: { goalType: "FOLLOWERS", priority: "1", preferredFormats: [] },
  });

  async function onSubmit(values: FormValues) {
    setError(null);
    const current = Number(values.currentValue);
    const target = Number(values.targetValue);
    if (Number.isNaN(current) || Number.isNaN(target) || current < 0 || target < 0) {
      setError("Current and target values must be non-negative numbers.");
      return;
    }
    if (target <= current) {
      setError("Target value must be greater than the current value for a growth goal.");
      return;
    }
    const res = await fetch(`/api/creator-profiles/${profileId}/goals`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        goalType: values.goalType,
        currentValue: current,
        targetValue: target,
        targetDate: values.targetDate || undefined,
        priority: values.priority ? Number(values.priority) : undefined,
        weeklyCapacity: values.weeklyCapacity ? Number(values.weeklyCapacity) : undefined,
        preferredFormats: values.preferredFormats,
      }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => null);
      setError(data?.error?.message ?? "Could not save the goal.");
      return;
    }
    form.reset({ goalType: values.goalType, priority: "1", preferredFormats: [] });
    router.refresh();
  }

  return (
    <Card>
      <CardContent className="p-6">
        <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4 sm:grid-cols-3">
          <div>
            <Label htmlFor="goalType">Goal type</Label>
            <Select id="goalType" {...form.register("goalType")}>
              {goalTypeEnum.options.map((g) => (
                <option key={g} value={g}>
                  {g.replace(/_/g, " ").toLowerCase()}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="currentValue">Current value</Label>
            <Input id="currentValue" type="number" min={0} step="any" {...form.register("currentValue", { required: true })} />
            <FieldError message={form.formState.errors.currentValue ? "Required" : undefined} />
          </div>
          <div>
            <Label htmlFor="targetValue">Target value</Label>
            <Input id="targetValue" type="number" min={0} step="any" {...form.register("targetValue", { required: true })} />
            <FieldError message={form.formState.errors.targetValue ? "Required" : undefined} />
          </div>
          <div>
            <Label htmlFor="targetDate">Target date (optional)</Label>
            <Input id="targetDate" type="date" {...form.register("targetDate")} />
          </div>
          <div>
            <Label htmlFor="priority">Priority (1 = highest)</Label>
            <Input id="priority" type="number" min={1} max={5} {...form.register("priority")} />
          </div>
          <div>
            <Label htmlFor="weeklyCapacity">Weekly content capacity</Label>
            <Input id="weeklyCapacity" type="number" min={0} max={100} {...form.register("weeklyCapacity")} />
          </div>
          <div className="sm:col-span-3">
            <Label>Preferred formats</Label>
            <div className="flex flex-wrap gap-4">
              {contentTypeEnum.options.map((t) => (
                <label key={t} className="flex items-center gap-2 text-sm text-ink-secondary">
                  <input type="checkbox" value={t} {...form.register("preferredFormats")} />
                  {t.replace(/_/g, " ").toLowerCase()}
                </label>
              ))}
            </div>
          </div>
          {error ? <p className="text-xs text-critical sm:col-span-3">{error}</p> : null}
          <div className="sm:col-span-3">
            <Button type="submit" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting ? "Saving…" : "Create goal"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
