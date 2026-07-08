import * as React from "react";
import { cn } from "@/lib/utils";

const styles: Record<string, string> = {
  default: "bg-brand-soft text-brand-strong",
  outline: "border border-hairline text-ink-secondary",
  good: "bg-good/10 text-[#006300]",
  warning: "bg-warning/15 text-[#7a5200]",
  critical: "bg-critical/10 text-critical",
  processing: "bg-[color:var(--series-1)]/10 text-[color:var(--series-1)]",
};

export function Badge({
  className,
  variant = "default",
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { variant?: keyof typeof styles }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium",
        styles[variant] ?? styles.default,
        className,
      )}
      {...props}
    />
  );
}

export function AuditStatusBadge({ status }: { status: string }) {
  const variant =
    status === "COMPLETED" ? "good" : status === "FAILED" ? "critical" : status === "PROCESSING" ? "processing" : "outline";
  return <Badge variant={variant}>{status}</Badge>;
}
