/* eslint-disable @next/next/no-img-element */
import { UserRound } from "lucide-react";

import { cn } from "@/lib/utils";

export function initialsOf(name?: string | null) {
  return (
    name
      ?.split(" ")
      .filter(Boolean)
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || ""
  );
}

export function Avatar({
  name,
  image,
  className,
}: {
  name?: string | null;
  image?: string | null;
  className?: string;
}) {
  const initials = initialsOf(name);
  return (
    <span
      className={cn(
        "relative grid size-9 shrink-0 place-items-center overflow-hidden rounded-full border border-line bg-ink-soft text-xs font-semibold text-ink",
        className,
      )}
    >
      {image ? (
        <img src={image} alt="" className="size-full object-cover" />
      ) : initials ? (
        initials
      ) : (
        <UserRound className="size-4" />
      )}
    </span>
  );
}
