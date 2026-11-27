"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { AccountMenu, ThemeToggle } from "@/components/account-menu";
import { BrandMark } from "@/components/kit";
import { cn } from "@/lib/utils";

const links = [
  { href: "/workspaces", label: "Workspaces" },
  { href: "/memory", label: "Memory" },
];

/**
 * Frame for every signed-in screen: a slim header with the main sections.
 * `workspaceId` keeps "Workspaces" marked active inside a workspace.
 */
export function AppShell({
  children,
  workspaceId,
}: {
  children: ReactNode;
  workspaceId?: string;
}) {
  const pathname = usePathname();
  return (
    <div className="flex min-h-screen flex-col bg-paper">
      <header className="sticky top-0 z-40 border-b border-line bg-paper/92 backdrop-blur">
        <div className="flex h-16 w-full items-center gap-4 px-4 sm:px-6">
          <Link
            href="/workspaces"
            className="flex min-h-11 items-center gap-2.5 rounded-lg"
            aria-label="Copy Pen LM workspaces"
          >
            <BrandMark />
            <span className="hidden font-heading text-[1.05rem] font-bold tracking-[-0.02em] sm:inline">
              Copy Pen LM
            </span>
          </Link>
          <nav
            aria-label="Main"
            className="ml-2 flex h-full items-stretch gap-1 sm:ml-6"
          >
            {links.map(({ href, label }) => {
              const active =
                pathname.startsWith(href) ||
                (href === "/workspaces" && Boolean(workspaceId));
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative flex items-center px-3 text-sm font-medium transition-colors",
                    active
                      ? "text-ink after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:rounded-full after:bg-ink"
                      : "text-pencil hover:text-graphite",
                  )}
                >
                  {label}
                </Link>
              );
            })}
          </nav>
          <div className="ml-auto flex items-center gap-1.5">
            <ThemeToggle />
            <AccountMenu />
          </div>
        </div>
      </header>
      <main className="min-w-0 flex-1">{children}</main>
    </div>
  );
}
