"use client";

import Link from "next/link";
import { useState } from "react";
import { LogOut, UserRound } from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { authClient } from "@/lib/auth-client";

export function AuthActions() {
  const [error, setError] = useState<string | null>(null);
  const session = authClient.useSession();
  const user = session.data?.user;
  const initials =
    user?.name
      ?.split(" ")
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "U";

  if (session.isPending) {
    return (
      <div
        className="size-9 animate-pulse rounded-full bg-muted"
        aria-label="Loading account"
      />
    );
  }

  if (!user) {
    return (
      <div className="flex items-center gap-2">
        <Button render={<Link href="/sign-in" />} variant="ghost">
          Sign in
        </Button>
        <Button render={<Link href="/sign-in" />}>Get started</Button>
      </div>
    );
  }

  return (
    <div className="relative">
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon"
              className="rounded-full p-0"
              aria-label="Open user menu"
            />
          }
        >
          <Avatar>
            <AvatarImage src={user.image || undefined} alt="" />
            <AvatarFallback>
              {initials || <UserRound className="size-4" />}
            </AvatarFallback>
          </Avatar>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64">
          <DropdownMenuGroup>
            <DropdownMenuLabel>
              <p className="truncate text-sm text-foreground">
                {user.name || "Account"}
              </p>
              <p className="truncate text-xs font-normal text-muted-foreground">
                {user.email}
              </p>
            </DropdownMenuLabel>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem render={<Link href="/workspaces" />}>
            <UserRound /> Open workspaces
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={async () => {
              setError(null);
              try {
                const result = await authClient.signOut();
                if (result.error) {
                  setError(result.error.message || "Could not sign out.");
                  return;
                }
                // Hard redirect to fully clear better-auth's in-memory session cache.
                window.location.href = "/";
              } catch (logoutError) {
                setError(
                  logoutError instanceof Error
                    ? logoutError.message
                    : "Could not sign out.",
                );
              }
            }}
          >
            <LogOut /> Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {error && (
        <p
          role="alert"
          className="absolute right-0 top-11 z-50 w-56 rounded-xl border border-destructive/30 bg-background p-2 text-xs text-destructive"
        >
          {error}
        </p>
      )}
    </div>
  );
}
