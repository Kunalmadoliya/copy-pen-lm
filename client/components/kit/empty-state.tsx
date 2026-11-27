import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * A blank ruled page with a short prompt. Use it wherever a list is empty,
 * and always give the person the next action.
 */
export function EmptyState({
  icon,
  title,
  children,
  action,
  className,
}: {
  icon?: ReactNode;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "ruled flex flex-col items-center justify-center rounded-xl border border-dashed border-line px-6 py-10 text-center",
        className,
      )}
    >
      {icon && (
        <div className="mb-4 grid size-11 place-items-center rounded-full border border-line bg-sheet text-ink [&_svg]:size-5">
          {icon}
        </div>
      )}
      <p className="font-heading text-lg font-semibold">{title}</p>
      {children && (
        <p className="mt-1.5 max-w-sm text-sm leading-6 text-pencil">
          {children}
        </p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
