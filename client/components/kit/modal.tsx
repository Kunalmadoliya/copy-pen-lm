"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

import { cn } from "@/lib/utils";

type Side = "center" | "left" | "right";

const sideClass: Record<Side, string> = {
  center:
    "m-auto w-[min(94vw,34rem)] max-h-[90dvh] rounded-xl border animate-[pop-in_160ms_ease-out]",
  left: "my-0 ml-0 mr-auto h-dvh max-h-none w-[min(88vw,22rem)] border-r animate-[slide-from-left_200ms_ease-out]",
  right:
    "my-0 ml-auto mr-0 h-dvh max-h-none w-[min(94vw,40rem)] border-l animate-[slide-from-right_200ms_ease-out]",
};

/**
 * Accessible dialog built on the native <dialog> element.
 * Escape, the close button, and clicking the backdrop all call `onClose`.
 * Use `side="left" | "right"` for a drawer that slides from the edge.
 */
export function Modal({
  open,
  onClose,
  title,
  description,
  side = "center",
  hideHeader = false,
  className,
  bodyClassName,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  side?: Side;
  /** Keep the title for screen readers but don't show the header bar. */
  hideHeader?: boolean;
  className?: string;
  bodyClassName?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      onClose={onClose}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === ref.current) onClose();
      }}
      className={cn(
        "max-w-none overflow-hidden border-line bg-sheet p-0 text-graphite shadow-[0_30px_80px_-30px_rgb(15_21_41/0.55)] backdrop:backdrop-blur-[2px]",
        sideClass[side],
        className,
      )}
    >
      {open && (
        <div className="flex h-full max-h-[inherit] flex-col">
          {hideHeader ? (
            <h2 id={titleId} className="sr-only">
              {title}
            </h2>
          ) : (
            <div className="flex shrink-0 items-start justify-between gap-4 border-b border-line px-6 py-5">
              <div className="min-w-0">
                <h2
                  id={titleId}
                  className="font-heading text-xl font-semibold tracking-[-0.01em]"
                >
                  {title}
                </h2>
                {description && (
                  <p id={descId} className="mt-1 text-sm text-pencil">
                    {description}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="-mr-2 -mt-1 grid size-9 shrink-0 place-items-center rounded-lg text-pencil hover:bg-wash hover:text-graphite"
              >
                <X className="size-4" />
              </button>
            </div>
          )}
          <div
            className={cn(
              "min-h-0 flex-1 overflow-y-auto",
              !hideHeader && "px-6 py-5",
              bodyClassName,
            )}
          >
            {children}
          </div>
        </div>
      )}
    </dialog>
  );
}
