import Link from "next/link";
import { Card } from "./card";
import { buttonVariants } from "./button";

export function EmptyState({
  title,
  description,
  actionHref,
  actionLabel,
}: {
  title: string;
  description: string;
  actionHref?: string;
  actionLabel?: string;
}) {
  return (
    <Card className="flex flex-col items-center gap-3 border-dashed p-10 text-center">
      <p className="text-sm font-semibold">{title}</p>
      <p className="max-w-md text-xs text-ink-muted">{description}</p>
      {actionHref && actionLabel ? (
        <Link href={actionHref} className={buttonVariants({ variant: "secondary", size: "sm" })}>
          {actionLabel}
        </Link>
      ) : null}
    </Card>
  );
}
