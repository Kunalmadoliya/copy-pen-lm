"use client";

import type { ReactNode } from "react";
import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";

import { authClient } from "@/lib/auth-client";
import { Skeleton } from "@/components/ui/skeleton";

export function AuthGate({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const session = authClient.useSession();

  useEffect(() => {
    if (!session.isPending && !session.data?.user) {
      router.replace(`/sign-in?next=${encodeURIComponent(pathname)}`);
    }
  }, [pathname, router, session.data?.user, session.isPending]);

  if (session.isPending || !session.data?.user) {
    return <div className="mx-auto flex min-h-screen max-w-6xl items-center justify-center p-6"><Skeleton className="h-40 w-full max-w-xl" /></div>;
  }

  return children;
}
