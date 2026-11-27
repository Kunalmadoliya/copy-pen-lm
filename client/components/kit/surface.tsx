import type { HTMLAttributes, ReactNode } from "react";

import { cn } from "@/lib/utils";

/** A sheet of paper: the basic surface for grouped content. */
export function Paper({
  className,
  tone = "plain",
  ...props
}: HTMLAttributes<HTMLDivElement> & { tone?: "plain" | "danger" | "ink" }) {
  return (
    <div
      className={cn(
        "rounded-xl border bg-sheet",
        tone === "plain" && "border-line",
        tone === "danger" && "border-danger/30",
        tone === "ink" && "border-ink/40",
        className,
      )}
      {...props}
    />
  );
}

/** Page title block used at the top of app screens. */
export function PageHeader({
  title,
  description,
  action,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col justify-between gap-5 border-b border-line pb-6 sm:flex-row sm:items-end",
        className,
      )}
    >
      <div className="min-w-0">
        <h1 className="font-heading text-3xl font-bold tracking-[-0.02em] sm:text-[2.5rem] sm:leading-[1.1]">
          {title}
        </h1>
        {description && (
          <p className="mt-2 max-w-xl text-pencil">{description}</p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

/** Small heading for a panel or column inside the app. */
export function PanelTitle({
  title,
  note,
  className,
}: {
  title: ReactNode;
  note?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("min-w-0", className)}>
      <h2 className="truncate font-heading text-base font-semibold">{title}</h2>
      {note && <p className="mt-0.5 truncate text-xs text-pencil">{note}</p>}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("animate-pulse rounded-xl bg-wash", className)}
    />
  );
}

export function ErrorNote({
  title,
  message,
  action,
  className,
}: {
  title: string;
  message?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <Paper tone="danger" className={cn("p-5", className)} role="alert">
      <p className="font-medium text-graphite">{title}</p>
      {message && <p className="mt-1 text-sm text-pencil">{message}</p>}
      {action && <div className="mt-4">{action}</div>}
    </Paper>
  );
}
