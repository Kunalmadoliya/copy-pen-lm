import type { ReactNode } from "react";
import { Check, CircleAlert, Clock3, LoaderCircle } from "lucide-react";

import { cn } from "@/lib/utils";

export type TagTone = "neutral" | "ink" | "done" | "danger" | "highlight";

const tones: Record<TagTone, string> = {
  neutral: "bg-wash text-pencil",
  ink: "bg-ink-soft text-ink",
  done: "bg-done-soft text-done",
  danger: "bg-danger-soft text-danger",
  highlight: "bg-highlight/70 text-[#1e2230]",
};

export function Tag({
  tone = "neutral",
  children,
  className,
}: {
  tone?: TagTone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-5 shrink-0 items-center gap-1 rounded-md px-1.5 text-xs font-medium leading-none [&_svg]:size-3",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export type JobStatus = "PENDING" | "PROCESSING" | "READY" | "FAILED";

const statusCopy: Record<JobStatus, string> = {
  PENDING: "Waiting",
  PROCESSING: "Reading",
  READY: "Ready",
  FAILED: "Failed",
};

/** Status of a source or generated item, as a small tag. */
export function StatusTag({
  status,
  className,
}: {
  status: JobStatus;
  className?: string;
}) {
  const tone: TagTone =
    status === "READY" ? "done" : status === "FAILED" ? "danger" : "neutral";
  const Icon =
    status === "READY"
      ? Check
      : status === "FAILED"
        ? CircleAlert
        : status === "PROCESSING"
          ? LoaderCircle
          : Clock3;
  return (
    <Tag tone={tone} className={className}>
      <Icon className={status === "PROCESSING" ? "animate-spin" : undefined} />
      {statusCopy[status]}
    </Tag>
  );
}
