"use client";

import { useState } from "react";
import { LoaderCircle } from "lucide-react";

import { Brand, Button } from "@/components/kit";
import { authClient } from "@/lib/auth-client";

function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className="size-4.5">
      <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3c-1.6 4.7-6.1 8-11.3 8-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2c-2 1.5-4.5 2.4-7.2 2.4-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z" />
    </svg>
  );
}

export default function SignInPage() {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const continueWithGoogle = async () => {
    setLoading(true);
    setError(null);
    const result = await authClient.signIn.social({
      provider: "google",
      callbackURL: `${window.location.origin}/workspaces`,
    });
    if (result.error) {
      setError(
        result.error.message ||
          "Google sign-in didn't start. Check your connection and try again.",
      );
      setLoading(false);
    }
  };

  return (
    <main className="grid min-h-screen bg-paper lg:grid-cols-[1.1fr_1fr]">
      {/* Left: a copy page with a handwritten note */}
      <section
        aria-hidden="true"
        className="ruled margin-rule relative hidden border-r border-line [--margin-x:4.5rem] [--ruling:2.25rem] lg:block"
      >
        <div className="absolute inset-x-0 top-[6.75rem] pl-[6.25rem] pr-12">
          <p className="ink-hand text-[1.7rem] leading-[2.25rem]">
            Things to finish before the exam
          </p>
          <ul className="ink-hand mt-[2.25rem] text-xl leading-[2.25rem] text-graphite/80">
            <li>
              <span className="line-through decoration-ink/70 decoration-2">
                find where I saved the DBMS notes
              </span>
            </li>
            <li>
              <span className="line-through decoration-ink/70 decoration-2">
                rewatch normalization lecture
              </span>
            </li>
            <li>
              <span className="hl">make flashcards for unit 3</span>
            </li>
            <li>do one full practice quiz</li>
          </ul>
          <p className="ink-hand mt-[2.25rem] -rotate-2 text-lg leading-[2.25rem] text-margin">
            all of it in one place now
          </p>
        </div>
      </section>

      {/* Right: sign in */}
      <section className="flex flex-col px-6 py-6 sm:px-12">
        <Brand />
        <div className="flex flex-1 items-center">
          <div className="w-full max-w-sm py-16">
            <h1 className="font-heading text-4xl font-extrabold leading-[1.05] tracking-[-0.035em]">
              Sign in to your workspaces
            </h1>
            <p className="mt-3 leading-7 text-pencil">
              Use your Google account. New here? Signing in creates your
              account.
            </p>
            <Button
              variant="outline"
              size="lg"
              onClick={() => void continueWithGoogle()}
              disabled={loading}
              className="mt-8 w-full border-graphite/25"
            >
              {loading ? (
                <LoaderCircle className="animate-spin" />
              ) : (
                <GoogleMark />
              )}
              Continue with Google
            </Button>
            {error && (
              <p role="alert" className="mt-4 text-sm text-danger">
                {error}
              </p>
            )}
            <p className="mt-8 border-t border-line pt-5 text-sm leading-6 text-pencil">
              Your workspaces, sources and chats are private to your account.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
