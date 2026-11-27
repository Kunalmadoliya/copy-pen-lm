"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  CircleAlert,
  FileCode2,
  FileText,
  Globe2,
  LoaderCircle,
  Play,
  Trash2,
  Type,
} from "lucide-react";

import { AppShell } from "@/components/app-shell";
import { Button, EmptyState, ErrorNote, StatusTag } from "@/components/kit";
import { apiFetch, queryKeys, type Source, type SourceType } from "@/lib/api";

const sourceIcons: Record<SourceType, typeof FileText> = {
  PDF: FileText,
  WEBSITE: Globe2,
  YOUTUBE: Play,
  TEXT: Type,
  MARKDOWN: FileCode2,
};

const sourceLabels: Record<SourceType, string> = {
  PDF: "PDF",
  WEBSITE: "Website",
  YOUTUBE: "YouTube video",
  TEXT: "Notes",
  MARKDOWN: "Markdown notes",
};

export default function SourceDetailPage() {
  const { workspaceId, sourceId } = useParams<{
    workspaceId: string;
    sourceId: string;
  }>();
  const queryClient = useQueryClient();
  const source = useQuery({
    queryKey: queryKeys.source(workspaceId, sourceId),
    queryFn: () =>
      apiFetch<Source>(`/api/workspaces/${workspaceId}/sources/${sourceId}`),
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return status === "PENDING" || status === "PROCESSING" ? 3000 : false;
    },
  });
  const remove = useMutation({
    mutationFn: () =>
      apiFetch<void>(`/api/workspaces/${workspaceId}/sources/${sourceId}`, {
        method: "DELETE",
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["workspaces", workspaceId, "sources"],
      });
      window.location.href = `/workspaces/${workspaceId}`;
    },
  });

  const back = (
    <Link
      href={`/workspaces/${workspaceId}`}
      className="inline-flex min-h-10 items-center gap-1.5 rounded-lg text-sm text-pencil hover:text-graphite"
    >
      <ArrowLeft className="size-4" /> Back to workspace
    </Link>
  );

  if (source.isPending) {
    return (
      <AppShell workspaceId={workspaceId}>
        <div className="grid min-h-[calc(100vh-4rem)] place-items-center">
          <LoaderCircle className="size-7 animate-spin text-ink" />
        </div>
      </AppShell>
    );
  }
  if (source.isError) {
    return (
      <AppShell workspaceId={workspaceId}>
        <div className="mx-auto max-w-3xl px-5 py-8 sm:px-8">
          {back}
          <ErrorNote
            className="mt-6"
            title="This source couldn't be opened."
            message={source.error.message}
          />
        </div>
      </AppShell>
    );
  }

  const data = source.data;
  const Icon = sourceIcons[data.type];
  const processingError =
    typeof data.metadata?.processingError === "string"
      ? data.metadata.processingError
      : null;

  return (
    <AppShell workspaceId={workspaceId}>
      <div className="mx-auto max-w-4xl px-5 py-6 sm:px-8 sm:py-8">
        {back}
        <header className="mt-6 flex flex-col justify-between gap-5 border-b border-line pb-6 sm:flex-row sm:items-start">
          <div className="min-w-0">
            <p className="flex items-center gap-2 text-sm text-pencil">
              <Icon className="size-4 text-ink" />
              {sourceLabels[data.type]}
              <StatusTag status={data.status} />
            </p>
            <h1 className="mt-2 wrap-break-word font-heading text-3xl font-bold tracking-[-0.02em] sm:text-4xl">
              {data.title}
            </h1>
            {data.url && (
              <a
                className="mt-2 block wrap-break-word text-sm text-pencil underline decoration-line underline-offset-4 hover:text-ink"
                href={data.url}
                target="_blank"
                rel="noreferrer"
              >
                {data.url}
              </a>
            )}
          </div>
          <Button
            variant="danger"
            disabled={remove.isPending}
            onClick={() => {
              if (
                window.confirm(
                  "Delete this source? Answers and study material won't be able to cite it any more.",
                )
              )
                remove.mutate();
            }}
          >
            <Trash2 /> Delete source
          </Button>
        </header>

        {processingError && (
          <div
            role="alert"
            className="mt-6 flex gap-3 rounded-lg border border-danger/30 bg-danger-soft p-4 text-sm text-danger"
          >
            <CircleAlert className="size-5 shrink-0" />
            <p>{processingError}</p>
          </div>
        )}
        {remove.error && (
          <p role="alert" className="mt-4 text-sm text-danger">
            {remove.error.message}
          </p>
        )}

        {data.content ? (
          <article className="margin-rule mt-8 rounded-sm border border-line bg-sheet [--margin-x:2.75rem]">
            <pre className="ruled max-h-[65vh] overflow-auto whitespace-pre-wrap wrap-break-word py-[0.4rem] pl-16 pr-6 font-sans text-[0.95rem] leading-8 text-graphite [--ruling:2rem]">
              {data.content}
            </pre>
          </article>
        ) : (
          <EmptyState
            className="mt-8 min-h-64"
            icon={
              data.status === "FAILED" ? (
                <CircleAlert />
              ) : data.status === "READY" ? (
                <Icon />
              ) : (
                <LoaderCircle className="animate-spin" />
              )
            }
            title={
              data.status === "FAILED"
                ? "Nothing could be read from this source"
                : data.status === "READY"
                  ? "Ready to use in chat"
                  : "Still reading this source"
            }
          >
            {data.status === "FAILED"
              ? "Delete it and try a different file or link."
              : data.status === "READY"
                ? "This source is indexed, so answers and study material can cite it. There's no text preview for it here."
                : "The text will appear here once it shows Ready. This page updates by itself."}
          </EmptyState>
        )}
      </div>
    </AppShell>
  );
}
