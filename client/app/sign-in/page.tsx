"use client";

import {useState} from "react";
import {BookOpen, Check, LoaderCircle, PenLine} from "lucide-react";

import {Button} from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {authClient} from "@/lib/auth-client";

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
      setError(result.error.message || "Google sign-in could not start.");
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-muted/40 p-5">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-4xl border border-border bg-background shadow-xl md:grid-cols-[1fr_0.9fr]">
        <div className="hidden bg-foreground p-10 text-background md:flex md:flex-col md:justify-between">
          <div>
            <div className="relative flex size-11 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
              <BookOpen className="size-6" />
              <PenLine className="absolute bottom-1 right-1 size-3" />
            </div>
            <h1 className="mt-10 max-w-sm font-heading text-4xl font-semibold leading-tight">
              Study from what you actually need to know.
            </h1>
          </div>
          <div className="space-y-3 text-sm text-background/70">
            <p className="flex items-center gap-2">
              <Check className="size-4 text-primary" /> Bring your own sources
            </p>
            <p className="flex items-center gap-2">
              <Check className="size-4 text-primary" /> Trace every answer
            </p>
            <p className="flex items-center gap-2">
              <Check className="size-4 text-primary" /> Make material for review
            </p>
          </div>
        </div>
        <Card className="rounded-none border-0 shadow-none">
          <CardHeader className="p-8 pb-4 sm:p-12 sm:pb-5">
            <div className="flex items-center gap-2 font-heading text-lg font-semibold md:hidden">
              <span className="relative flex size-8 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                <BookOpen className="size-4" />
                <PenLine className="absolute bottom-1 right-1 size-2.5" />
              </span>
              CopyPenLM
            </div>
            <CardTitle className="mt-8 font-heading text-3xl sm:mt-0">
              Welcome back
            </CardTitle>
            <CardDescription>
              Continue with Google to open your learning workspaces.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-8 pt-4 sm:p-12 sm:pt-5">
            <Button
              onClick={continueWithGoogle}
              disabled={loading}
              className="h-12 w-full"
            >
              {loading ? (
                <LoaderCircle className="animate-spin" />
              ) : (
                <span className="font-bold">G</span>
              )}{" "}
              Continue with Google
            </Button>
            {error && (
              <p role="alert" className="mt-4 text-sm text-destructive">
                {error}
              </p>
            )}
            <p className="mt-6 text-center text-xs leading-5 text-muted-foreground">
              Your account keeps your workspaces and sources private.
            </p>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
