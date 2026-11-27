"use client";

import type { ReactNode } from "react";
import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";

import { BrandMark } from "@/components/kit";
import { authClient } from "@/lib/auth-client";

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
    return (
      <div
        className="grid min-h-screen place-items-center bg-paper"
        aria-busy="true"
        aria-label="Checking your sign-in"
      >
        <BrandMark className="size-10 animate-pulse" />
      </div>
    );
  }

  return children;
}
