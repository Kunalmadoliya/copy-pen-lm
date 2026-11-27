import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

import { cn } from "@/lib/utils";

export type ButtonVariant = "ink" | "outline" | "ghost" | "quiet" | "danger";
export type ButtonSize = "sm" | "md" | "lg" | "icon" | "icon-sm";

const base =
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg font-medium select-none " +
  "transition-[background-color,color,border-color,box-shadow] duration-150 active:translate-y-px " +
  "disabled:pointer-events-none disabled:opacity-45 aria-disabled:pointer-events-none aria-disabled:opacity-45 " +
  "[&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4";

const variants: Record<ButtonVariant, string> = {
  ink: "bg-ink text-on-ink shadow-[inset_0_-2px_0_rgb(0_0_0/0.14)] hover:bg-ink/90",
  outline:
    "border border-line bg-sheet text-graphite hover:border-ink/45 hover:text-ink",
  ghost: "text-pencil hover:bg-wash hover:text-graphite",
  quiet: "bg-ink-soft text-ink hover:bg-ink-soft/70",
  danger: "bg-danger-soft text-danger hover:bg-danger/15",
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-[13px]",
  md: "h-10 px-4 text-sm",
  lg: "h-12 px-5 text-[15px]",
  icon: "size-10",
  "icon-sm": "size-8",
};

export function buttonClass({
  variant = "ink",
  size = "md",
  className,
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
} = {}) {
  return cn(base, variants[variant], sizes[size], className);
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** When set, renders a Next.js link styled as a button. */
  href?: string;
  children?: ReactNode;
};

export function Button({
  variant = "ink",
  size = "md",
  href,
  className,
  type = "button",
  children,
  ...props
}: ButtonProps) {
  const classes = buttonClass({ variant, size, className });
  if (href) {
    return (
      <Link
        href={href}
        className={classes}
        aria-label={props["aria-label"]}
      >
        {children}
      </Link>
    );
  }
  return (
    <button type={type} className={classes} {...props}>
      {children}
    </button>
  );
}
