"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FolderOpen, LogOut, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";

import { Avatar, Button, MenuItem, Popover } from "@/components/kit";
import { authClient } from "@/lib/auth-client";

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label="Switch between light and dark"
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
    >
      <Moon className="dark:hidden" />
      <Sun className="hidden dark:block" />
    </Button>
  );
}

/** Avatar button with the signed-in user's details and sign-out. */
export function AccountMenu({ showWorkspacesLink = false }: { showWorkspacesLink?: boolean }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const session = authClient.useSession();
  const user = session.data?.user;

  const signOut = async () => {
    setError(null);
    try {
      const result = await authClient.signOut();
      if (result.error) {
        setError(result.error.message || "Sign-out failed. Try again.");
        return;
      }
      // Hard redirect to fully clear better-auth's in-memory session cache.
      window.location.href = "/";
    } catch (signOutError) {
      setError(
        signOutError instanceof Error
          ? signOutError.message
          : "Sign-out failed. Try again.",
      );
    }
  };

  return (
    <Popover
      role="menu"
      label="Account"
      trigger={(props) => (
        <button
          type="button"
          aria-label="Open account menu"
          className="rounded-full"
          {...props}
        >
          <Avatar name={user?.name} image={user?.image} />
        </button>
      )}
    >
      {(close) => (
        <>
          <div className="border-b border-line px-3 pb-3 pt-2">
            <p className="truncate text-sm font-medium">
              {user?.name || "Your account"}
            </p>
            {user?.email && (
              <p className="truncate text-xs text-pencil">{user.email}</p>
            )}
          </div>
          <div className="pt-1.5">
            {showWorkspacesLink && (
              <MenuItem
                onClick={() => {
                  close();
                  router.push("/workspaces");
                }}
              >
                <FolderOpen /> Open workspaces
              </MenuItem>
            )}
            <MenuItem onClick={() => void signOut()}>
              <LogOut /> Sign out
            </MenuItem>
          </div>
          {error && (
            <p role="alert" className="px-3 pb-2 pt-1 text-xs text-danger">
              {error}
            </p>
          )}
        </>
      )}
    </Popover>
  );
}
