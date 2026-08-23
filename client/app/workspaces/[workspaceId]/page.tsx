"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  Check,
  CircleAlert,
  Clock3,
  FileCode2,
  FileText,
  Globe2,
  LoaderCircle,
  Play,
  Search,
  Type,
} from "lucide-react";

import { AppShell } from "@/components/app-shell";
import { SourceDialog } from "@/components/source-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import {
  apiFetch,
  queryKeys,
  type Source,
  type SourceStatus,
  type SourceType,
  type Workspace,
} from "@/lib/api";

const typeIcons: Record<SourceType, typeof FileText> = {
  PDF: FileText,
  WEBSITE: Globe2,
  YOUTUBE: Play,
  TEXT: Type,
  MARKDOWN: FileCode2,
};
const statusLabels: Record<SourceStatus, string> = {
  PENDING: "Pending",
  PROCESSING: "Processing",
  READY: "Ready",
  FAILED: "Failed",
};

function StatusBadge({ status }: { status: SourceStatus }) {
  const Icon =
    status === "READY"
      ? Check
      : status === "FAILED"
        ? CircleAlert
        : status === "PROCESSING"
          ? LoaderCircle
          : Clock3;
  const style =
    status === "READY"
      ? "border-primary/40 text-primary"
      : status === "FAILED"
        ? "border-destructive/40 text-destructive"
        : "text-muted-foreground";
  return (
    <Badge variant="outline" className={style}>
      <Icon className={status === "PROCESSING" ? "animate-spin" : ""} />
      {statusLabels[status]}
    </Badge>
  );
}

export default function WorkspacePage() {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const [q, setQ] = useState("");
  const [type, setType] = useState("");
  const [status, setStatus] = useState("");
  const filters = {
    ...(q ? { q } : {}),
    ...(type ? { type } : {}),
    ...(status ? { status } : {}),
  };
  const workspace = useQuery({
    queryKey: queryKeys.workspace(workspaceId),
    queryFn: () => apiFetch<Workspace>(`/api/workspaces/${workspaceId}`),
  });
  const sources = useQuery({
    queryKey: queryKeys.sources(workspaceId, filters),
    queryFn: () =>
      apiFetch<Source[]>(
        `/api/workspaces/${workspaceId}/sources${new URLSearchParams(filters).toString() ? `?${new URLSearchParams(filters)}` : ""}`,
      ),
    refetchInterval: (query) =>
      query.state.data?.some(
        (source) =>
          source.status === "PENDING" || source.status === "PROCESSING",
      )
        ? 4000
        : false,
  });
  if (workspace.isPending)
    return (
      <AppShell workspaceId={workspaceId}>
        <div className="p-5 sm:p-8">
          <div className="h-8 w-60 animate-pulse rounded bg-muted" />
          <div className="mt-8 h-64 animate-pulse rounded-3xl bg-muted" />
        </div>
      </AppShell>
    );
  if (workspace.isError)
    return (
      <AppShell workspaceId={workspaceId}>
        <ErrorCard message={workspace.error.message} />
      </AppShell>
    );
  return (
    <AppShell workspaceId={workspaceId}>
      <div className="mx-auto max-w-7xl p-5 sm:p-8">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <Link
              href="/workspaces"
              className="text-sm text-muted-foreground hover:text-foreground"
            >
              ← All workspaces
            </Link>
            <h1 className="mt-3 font-heading text-3xl font-semibold tracking-tight">
              {workspace.data.title}
            </h1>
            <p className="mt-2 text-muted-foreground">
              {workspace.data.description || "Your source library"}
            </p>
          </div>
          <SourceDialog workspaceId={workspaceId} />
        </div>
        <div className="mt-8 grid gap-3 md:grid-cols-[minmax(0,1fr)_10rem_10rem] [&>div]:w-full">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={q}
              onChange={(event) => setQ(event.target.value)}
              placeholder="Search sources..."
              className="pl-9"
            />
          </div>
          <NativeSelect
            value={type}
            onChange={(event) => setType(event.target.value)}
          >
            <NativeSelectOption value="">All types</NativeSelectOption>
            <NativeSelectOption value="PDF">PDF</NativeSelectOption>
            <NativeSelectOption value="WEBSITE">Website</NativeSelectOption>
            <NativeSelectOption value="YOUTUBE">YouTube</NativeSelectOption>
            <NativeSelectOption value="TEXT">Text</NativeSelectOption>
            <NativeSelectOption value="MARKDOWN">Markdown</NativeSelectOption>
          </NativeSelect>
          <NativeSelect
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            <NativeSelectOption value="">All statuses</NativeSelectOption>
            <NativeSelectOption value="PENDING">Pending</NativeSelectOption>
            <NativeSelectOption value="PROCESSING">
              Processing
            </NativeSelectOption>
            <NativeSelectOption value="READY">Ready</NativeSelectOption>
            <NativeSelectOption value="FAILED">Failed</NativeSelectOption>
          </NativeSelect>
        </div>
        {sources.isPending && (
          <div className="mt-6 grid gap-3">
            <div className="h-20 animate-pulse rounded-2xl bg-muted" />
            <div className="h-20 animate-pulse rounded-2xl bg-muted" />
          </div>
        )}
        {sources.isError && (
          <ErrorCard
            message={sources.error.message}
            retry={() => sources.refetch()}
          />
        )}
        {sources.isSuccess && sources.data.length === 0 && (
          <Empty className="mt-6 min-h-72 border border-dashed border-border bg-background">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <FileText />
              </EmptyMedia>
              <EmptyTitle>
                {q || type || status
                  ? "No matching sources"
                  : "Add your first source"}
              </EmptyTitle>
              <EmptyDescription>
                {q || type || status
                  ? "Try changing your filters."
                  : "Add a PDF, website, video, text note, or Markdown document."}
              </EmptyDescription>
            </EmptyHeader>
            {!q && !type && !status && (
              <SourceDialog workspaceId={workspaceId} />
            )}
          </Empty>
        )}
        {sources.isSuccess && sources.data.length > 0 && (
          <div className="mt-6 grid gap-3">
            {sources.data.map((source) => {
              const Icon = typeIcons[source.type];
              const processingError =
                typeof source.metadata?.processingError === "string"
                  ? source.metadata.processingError
                  : null;
              return (
                <Card key={source.id} className="border-border bg-background">
                  <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
                    <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                      <Icon className="size-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <CardTitle className="truncate text-base">
                          {source.title}
                        </CardTitle>
                        <StatusBadge status={source.status} />
                      </div>
                      <CardDescription className="mt-1">
                        {source.type} · Added{" "}
                        {new Date(source.createdAt).toLocaleDateString()}
                      </CardDescription>
                      {processingError && (
                        <p className="mt-2 line-clamp-1 text-xs text-destructive">
                          {processingError}
                        </p>
                      )}
                    </div>
                    <Button
                      render={
                        <Link
                          href={`/workspaces/${workspaceId}/sources/${source.id}`}
                        />
                      }
                      variant="outline"
                      className="w-full sm:w-auto"
                    >
                      View <ArrowRight />
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}

function ErrorCard({
  message,
  retry,
}: {
  message: string;
  retry?: () => void;
}) {
  return (
    <Card className="m-5 border-destructive/30 sm:m-8">
      <CardHeader>
        <CardTitle>Something went wrong</CardTitle>
        <CardDescription>{message}</CardDescription>
      </CardHeader>
      {retry && (
        <CardContent>
          <Button variant="outline" onClick={retry}>
            Try again
          </Button>
        </CardContent>
      )}
    </Card>
  );
}
