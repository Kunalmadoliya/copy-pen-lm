"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  Brain,
  FolderKanban,
  Home,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  PanelLeft,
  PanelLeftClose,
  Plus,
  Sun,
  UserRound,
} from "lucide-react";
import { useTheme } from "next-themes";

import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { authClient } from "@/lib/auth-client";

function Brand() {
  return (
    <Link
      href="/workspaces"
      className="flex min-h-11 items-center gap-2.5"
      aria-label="CopyPenLM workspaces"
    >
      <span className="relative flex size-8 items-center justify-center rounded-xl bg-primary text-primary-foreground">
        <BookOpen className="size-4.25" />
        <span className="absolute bottom-1 right-1">
          <Plus className="size-2.5" />
        </span>
      </span>
      <span className="font-heading text-lg font-semibold tracking-tight">
        CopyPenLM
      </span>
    </Link>
  );
}

const links = [
  { href: "/workspaces", label: "Workspaces", icon: Home },
  { href: "/memory", label: "Memory", icon: Brain },
];

function Navigation({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav className="grid gap-1" aria-label="Main navigation">
      {links.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          onClick={onNavigate}
          href={href}
          className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <Icon className="size-4" />
          {label}
        </Link>
      ))}
    </nav>
  );
}

export function AppShell({
  children,
  workspaceId,
}: {
  children: ReactNode;
  workspaceId?: string;
}) {
  const { theme, setTheme } = useTheme();
  const router = useRouter();
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const [globalNavOpen, setGlobalNavOpen] = useState(true);
  const session = authClient.useSession();
  const user = session.data?.user;
  const initials =
    user?.name
      ?.split(" ")
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "U";
  const workspaceLinks = workspaceId
    ? [
        {
          href: `/workspaces/${workspaceId}`,
          label: "Sources",
          icon: FolderKanban,
        },
        {
          href: `/workspaces/${workspaceId}/chat`,
          label: "Chat",
          icon: MessageSquare,
        },
        {
          href: `/workspaces/${workspaceId}/artifacts`,
          label: "Study tools",
          icon: BookOpen,
        },
      ]
    : [];
  const signOut = async () => {
    setSignOutError(null);
    try {
      const result = await authClient.signOut();
      if (result.error) {
        setSignOutError(result.error.message || "Could not sign out.");
        return;
      }
      // Hard redirect to fully clear better-auth's in-memory session cache.
      // router.replace() is a soft nav and won't reset useSession() state.
      window.location.href = "/";
    } catch (logoutError) {
      setSignOutError(
        logoutError instanceof Error
          ? logoutError.message
          : "Could not sign out.",
      );
    }
  };
  return (
    <div className="min-h-screen bg-muted/30">
      <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur">
        <div className="flex h-16 w-full items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            {!workspaceId && (
              <Button
                variant="ghost"
                size="icon"
                aria-label={globalNavOpen ? "Hide navigation" : "Show navigation"}
                onClick={() => setGlobalNavOpen((open) => !open)}
                className="hidden lg:inline-flex"
              >
                {globalNavOpen ? <PanelLeftClose /> : <PanelLeft />}
              </Button>
            )}
            <div className="lg:hidden">
              <Sheet>
                <SheetTrigger
                  render={
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Open navigation"
                    />
                  }
                >
                  <Menu />
                </SheetTrigger>
                <SheetContent side="left" className="w-72 p-6">
                  <SheetHeader className="p-0">
                    <SheetTitle>
                      <Brand />
                    </SheetTitle>
                    <SheetDescription>
                      Manage your learning workspace.
                    </SheetDescription>
                  </SheetHeader>
                  {!workspaceId && <div className="mt-8"><Navigation /></div>}
                  {workspaceLinks.length > 0 && (
                    <div className="mt-6 border-t border-border pt-6">
                      <p className="mb-2 px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Current workspace
                      </p>
                      {workspaceLinks.map(({ href, label, icon: Icon }) => (
                        <Link
                          key={href}
                          href={href}
                          className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
                        >
                          <Icon className="size-4" />
                          {label}
                        </Link>
                      ))}
                    </div>
                  )}
                </SheetContent>
              </Sheet>
            </div>
            <Brand />
          </div>
          <div className="flex items-center gap-1.5">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Toggle theme"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            >
              {theme === "dark" ? <Sun /> : <Moon />}
            </Button>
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
                  {user?.image && <AvatarImage src={user.image} alt="" />}
                  <AvatarFallback>
                    {user ? initials : <UserRound className="size-4" />}
                  </AvatarFallback>
                </Avatar>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64">
                <DropdownMenuGroup>
                  <DropdownMenuLabel>
                    <p className="truncate text-sm text-foreground">
                      {user?.name || "Account"}
                    </p>
                    {user?.email && (
                      <p className="truncate text-xs font-normal text-muted-foreground">
                        {user.email}
                      </p>
                    )}
                  </DropdownMenuLabel>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={signOut}>
                  <LogOut />
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            {signOutError && (
              <span role="alert" className="max-w-40 text-xs text-destructive">
                {signOutError}
              </span>
            )}
          </div>
        </div>
      </header>
      <div className="flex w-full">
        {!workspaceId && globalNavOpen && (
          <aside className="hidden min-h-[calc(100vh-4rem)] w-64 shrink-0 border-r border-border bg-background p-5 lg:block">
            <Navigation />
          </aside>
        )}
        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}
