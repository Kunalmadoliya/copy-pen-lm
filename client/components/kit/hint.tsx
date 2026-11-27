import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * Shows a small note above its trigger on hover or keyboard focus.
 * Used for citation details. The trigger should be focusable (a button or link).
 */
export function Hint({
  trigger,
  children,
  className,
}: {
  trigger: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span className="group/hint relative inline-block">
      {trigger}
      <span
        role="tooltip"
        className={cn(
          "pointer-events-none invisible absolute bottom-full left-1/2 z-40 mb-2 w-72 -translate-x-1/2 rounded-lg border border-line bg-sheet p-3 text-left align-baseline text-sm font-normal leading-5 text-graphite opacity-0 shadow-[0_14px_40px_-18px_rgb(15_21_41/0.5)] transition-opacity duration-150",
          "group-hover/hint:visible group-hover/hint:opacity-100 group-focus-within/hint:visible group-focus-within/hint:opacity-100",
          className,
        )}
      >
        {children}
      </span>
    </span>
  );
}
