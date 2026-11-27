import Link from "next/link";

import { cn } from "@/lib/utils";

/** The logo mark: a ruled copy page with a margin line and a stroke of ink. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      aria-hidden="true"
      className={cn("size-8 shrink-0", className)}
    >
      <rect x="3" y="2.5" width="24" height="27" rx="3" fill="var(--sheet)" stroke="var(--graphite)" strokeWidth="1.6" />
      <path d="M3.8 11.5H26.2M3.8 17H26.2M3.8 22.5H26.2" stroke="var(--rule)" strokeWidth="1.4" />
      <path d="M9.5 3.3V28.7" stroke="var(--margin)" strokeWidth="1.4" />
      <path
        d="M12.5 15.4c2.2-2.6 3.6-2.9 4-1.6.5 1.6-1.6 3.6-.2 3.9 1.2.3 2.9-2.4 4.4-2.2 1.1.1.6 1.6 1.8 1.7"
        fill="none"
        stroke="var(--ink)"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Brand({
  href = "/",
  className,
}: {
  href?: string;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex min-h-11 items-center gap-2.5 rounded-lg",
        className,
      )}
      aria-label="Copy Pen LM home"
    >
      <BrandMark />
      <span className="font-heading text-[1.05rem] font-bold tracking-[-0.02em]">
        Copy Pen LM
      </span>
    </Link>
  );
}
