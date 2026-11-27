"use client";

import { AccountMenu } from "@/components/account-menu";
import { Button } from "@/components/kit";
import { authClient } from "@/lib/auth-client";

/** Header actions on public pages: sign-in links, or the account menu. */
export function AuthActions() {
  const session = authClient.useSession();

  if (session.isPending) {
    return (
      <div
        className="size-9 animate-pulse rounded-full bg-wash"
        aria-label="Loading account"
      />
    );
  }

  if (!session.data?.user) {
    return (
      <div className="flex items-center gap-1.5">
        <Button href="/sign-in" variant="ghost" size="sm" className="hidden sm:inline-flex">
          Sign in
        </Button>
        <Button href="/sign-in" size="sm" className="hidden sm:inline-flex">
          Start a workspace
        </Button>
        <Button href="/sign-in" size="sm" className="sm:hidden">
          Sign in
        </Button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <Button href="/workspaces" variant="outline" size="sm" className="hidden sm:inline-flex">
        Open workspaces
      </Button>
      <AccountMenu />
    </div>
  );
}
