"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, CircleAlert, Clock3, FileCode2, FileText, Globe2, LoaderCircle, Play, RefreshCw, Type } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { apiFetch, queryKeys, type Source, type SourceStatus, type SourceType } from "@/lib/api";

const icons: Record<SourceType, typeof FileText> = { PDF: FileText, WEBSITE: Globe2, YOUTUBE: Play, TEXT: Type, MARKDOWN: FileCode2 };
const labels: Record<SourceStatus, string> = { PENDING: "Pending", PROCESSING: "Processing", READY: "Ready", FAILED: "Failed" };

export default function SourceDetailPage() {
  const { workspaceId, sourceId } = useParams<{ workspaceId: string; sourceId: string }>();
  const source = useQuery({ queryKey: queryKeys.source(workspaceId, sourceId), queryFn: () => apiFetch<Source>(`/api/workspaces/${workspaceId}/sources/${sourceId}`), refetchInterval: (query) => query.state.data?.status === "PENDING" || query.state.data?.status === "PROCESSING" ? 4000 : false });
  if (source.isPending) return <AppShell workspaceId={workspaceId}><div className="p-5 sm:p-8"><div className="h-8 w-64 animate-pulse rounded bg-muted" /><div className="mt-8 h-80 animate-pulse rounded-3xl bg-muted" /></div></AppShell>;
  if (source.isError) return <AppShell workspaceId={workspaceId}><Card className="m-5 border-destructive/30 sm:m-8"><CardHeader><CardTitle>Source unavailable</CardTitle><CardDescription>{source.error.message}</CardDescription></CardHeader><CardContent><Button render={<Link href={`/workspaces/${workspaceId}`} />} variant="outline"><ArrowLeft /> Back to sources</Button></CardContent></Card></AppShell>;
  const Icon = icons[source.data.type];
  const error = typeof source.data.metadata?.processingError === "string" ? source.data.metadata.processingError : null;
  return <AppShell workspaceId={workspaceId}><div className="mx-auto max-w-5xl p-5 sm:p-8"><Link href={`/workspaces/${workspaceId}`} className="inline-flex min-h-11 items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> Back to sources</Link><div className="mt-8 flex flex-col gap-5 border-b border-border pb-8 sm:flex-row sm:items-start sm:justify-between"><div className="flex gap-4"><div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary"><Icon /></div><div><p className="text-sm uppercase tracking-wider text-muted-foreground">{source.data.type}</p><h1 className="mt-1 font-heading text-3xl font-semibold tracking-tight">{source.data.title}</h1><p className="mt-2 text-sm text-muted-foreground">Added {new Date(source.data.createdAt).toLocaleString()}</p></div></div><Badge variant="outline" className={source.data.status === "FAILED" ? "border-destructive/40 text-destructive" : source.data.status === "READY" ? "border-primary/40 text-primary" : "text-muted-foreground"}>{source.data.status === "READY" ? <span>✓</span> : source.data.status === "PROCESSING" ? <LoaderCircle className="animate-spin" /> : source.data.status === "FAILED" ? <CircleAlert /> : <Clock3 />}{labels[source.data.status]}</Badge></div>{source.data.status === "FAILED" && <Card className="mt-8 border-destructive/30 bg-destructive/5"><CardHeader><CardTitle className="text-base text-destructive">Processing failed</CardTitle><CardDescription>{error || "The source could not be prepared."}</CardDescription></CardHeader><CardContent><Button variant="outline" onClick={() => source.refetch()}><RefreshCw /> Check again</Button><p className="mt-3 text-xs text-muted-foreground">There is no reprocess endpoint currently mounted. Re-import the source from the workspace to try again.</p></CardContent></Card>}{source.data.status !== "READY" && source.data.status !== "FAILED" && <Card className="mt-8"><CardContent className="flex items-start gap-3 p-6"><LoaderCircle className="mt-0.5 size-5 animate-spin text-primary" /><div><p className="font-medium">Preparing this source</p><p className="mt-1 text-sm text-muted-foreground">We&apos;re extracting and organizing it. This page checks for updates automatically.</p></div></CardContent></Card>}{source.data.status === "READY" && <Card className="mt-8"><CardHeader><CardTitle>Source content</CardTitle><CardDescription>{source.data.url || "Stored in your workspace"}</CardDescription></CardHeader><CardContent>{source.data.content ? <pre className="max-h-[60vh] overflow-auto whitespace-pre-wrap font-mono text-sm leading-7 text-foreground">{source.data.content}</pre> : <p className="text-sm text-muted-foreground">Content is not available for display, but this source is ready for retrieval.</p>}</CardContent></Card>}</div></AppShell>;
}
