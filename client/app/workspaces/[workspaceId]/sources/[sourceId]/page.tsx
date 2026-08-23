"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, CircleAlert, FileCode2, FileText, Globe2, LoaderCircle, Play, Trash2, Type } from "lucide-react";

import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { apiFetch, queryKeys, type Source, type SourceType } from "@/lib/api";

const sourceIcons: Record<SourceType, typeof FileText> = {
  PDF: FileText,
  WEBSITE: Globe2,
  YOUTUBE: Play,
  TEXT: Type,
  MARKDOWN: FileCode2,
};

export default function SourceDetailPage() {
  const { workspaceId, sourceId } = useParams<{ workspaceId: string; sourceId: string }>();
  const queryClient = useQueryClient();
  const source = useQuery({
    queryKey: queryKeys.source(workspaceId, sourceId),
    queryFn: () => apiFetch<Source>(`/api/workspaces/${workspaceId}/sources/${sourceId}`),
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return status === "PENDING" || status === "PROCESSING" ? 3000 : false;
    },
  });
  const remove = useMutation({
    mutationFn: () => apiFetch<void>(`/api/workspaces/${workspaceId}/sources/${sourceId}`, { method: "DELETE" }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["workspaces", workspaceId, "sources"] });
      window.location.href = `/workspaces/${workspaceId}`;
    },
  });

  if (source.isPending) {
    return <AppShell workspaceId={workspaceId}><div className="grid min-h-[calc(100vh-4rem)] place-items-center"><LoaderCircle className="size-7 animate-spin text-primary" /></div></AppShell>;
  }
  if (source.isError) {
    return <AppShell workspaceId={workspaceId}><div className="mx-auto max-w-3xl p-5 sm:p-8"><Card className="border-destructive/30"><CardHeader><CardTitle>Source unavailable</CardTitle><CardDescription>{source.error.message}</CardDescription></CardHeader></Card></div></AppShell>;
  }

  const data = source.data;
  const Icon = sourceIcons[data.type];
  const processingError = typeof data.metadata?.processingError === "string" ? data.metadata.processingError : null;
  return (
    <AppShell workspaceId={workspaceId}>
      <div className="mx-auto max-w-4xl p-5 sm:p-8">
        <Button render={<Link href={`/workspaces/${workspaceId}`} />} variant="ghost" className="-ml-3 mb-6"><ArrowLeft /> Back to workspace</Button>
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
          <div className="flex min-w-0 items-start gap-4">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary"><Icon /></div>
            <div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-wider text-primary">{data.type} source</p><h1 className="mt-1 wrap-break-word font-heading text-3xl font-semibold tracking-tight">{data.title}</h1>{data.url && <a className="mt-2 block wrap-break-word text-sm text-muted-foreground underline underline-offset-4" href={data.url} target="_blank" rel="noreferrer">{data.url}</a>}</div>
          </div>
          <Button variant="destructive" disabled={remove.isPending} onClick={() => { if (window.confirm("Delete this source?")) remove.mutate(); }}><Trash2 /> Delete source</Button>
        </div>
        <div className="mt-8 flex items-center gap-3"><Badge variant={data.status === "FAILED" ? "destructive" : "outline"}>{data.status}</Badge>{data.status === "PROCESSING" && <LoaderCircle className="size-4 animate-spin text-muted-foreground" />}</div>
        {processingError && <div className="mt-6 flex gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive"><CircleAlert className="size-5 shrink-0" /><p>{processingError}</p></div>}
        {data.content ? <Card className="mt-8"><CardHeader><CardTitle>Source content</CardTitle><CardDescription>Use this material in chat and study tools.</CardDescription></CardHeader><CardContent><pre className="max-h-[60vh] overflow-auto whitespace-pre-wrap wrap-break-word font-mono text-sm leading-7 text-muted-foreground">{data.content}</pre></CardContent></Card> : <Empty className="mt-8 min-h-64 border border-dashed"><EmptyHeader><EmptyMedia variant="icon"><FileText /></EmptyMedia><EmptyTitle>Content is being prepared</EmptyTitle><EmptyDescription>This source will be available when processing reaches Ready.</EmptyDescription></EmptyHeader></Empty>}
      </div>
    </AppShell>
  );
}
