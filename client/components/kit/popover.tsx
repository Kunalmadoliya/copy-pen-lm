"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type ReactNode,
} from "react";

import { cn } from "@/lib/utils";

export type PopoverTriggerProps = {
  onClick: () => void;
  "aria-expanded": boolean;
  "aria-controls": string;
  "aria-haspopup": "dialog" | "menu";
};

/**
 * A small floating panel anchored to its trigger.
 * Closes on outside click and Escape. `children` may be a function that
 * receives `close` so items can dismiss the panel after acting.
 */
export function Popover({
  trigger,
  children,
  align = "end",
  role = "dialog",
  label,
  className,
}: {
  trigger: (props: PopoverTriggerProps) => ReactNode;
  children: ReactNode | ((close: () => void) => ReactNode);
  align?: "start" | "end";
  role?: "dialog" | "menu";
  label?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const id = useId();
  const close = () => setOpen(false);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      {trigger({
        onClick: () => setOpen((value) => !value),
        "aria-expanded": open,
        "aria-controls": id,
        "aria-haspopup": role,
      })}
      {open && (
        <div
          id={id}
          role={role}
          aria-label={label}
          className={cn(
            "absolute top-full z-50 mt-2 w-72 origin-top animate-[pop-in_120ms_ease-out] rounded-xl border border-line bg-sheet p-2 text-graphite shadow-[0_18px_50px_-20px_rgb(15_21_41/0.5)]",
            align === "end" ? "right-0" : "left-0",
            className,
          )}
        >
          {typeof children === "function" ? children(close) : children}
        </div>
      )}
    </div>
  );
}

/** A row inside a Popover used as a menu. */
export function MenuItem({
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      role="menuitem"
      className={cn(
        "flex min-h-10 w-full items-center gap-2.5 rounded-lg px-3 text-left text-sm text-graphite hover:bg-wash focus-visible:bg-wash [&_svg]:size-4 [&_svg]:text-pencil",
        className,
      )}
      {...props}
    />
  );
}
