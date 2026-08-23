"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, FolderOpen, LoaderCircle, Plus, Trash2 } from "lucide-react";

import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { apiFetch, ApiError, type ChatModel, type Workspace, queryKeys } from "@/lib/api";

function WorkspaceDialog() {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [icon, setIcon] = useState("");
  const [model, setModel] = useState<ChatModel>("gpt-4o-mini");
  const mutation = useMutation({
    mutationFn: () => apiFetch<Workspace>("/api/workspaces", { method: "POST", body: JSON.stringify({ title, description: description || undefined, icon: icon || undefined, defaultModel: model }) }),
    onSuccess: async () => { await queryClient.invalidateQueries({ queryKey: queryKeys.workspaces }); setOpen(false); setTitle(""); setDescription(""); setIcon(""); },
  });
  const error = mutation.error instanceof ApiError ? mutation.error : null;
  return <Dialog open={open} onOpenChange={setOpen}><DialogTrigger render={<Button><Plus /> New workspace</Button>} /><DialogContent><DialogHeader><DialogTitle>Create a workspace</DialogTitle><DialogDescription>Keep one subject, course, or project in its own space.</DialogDescription></DialogHeader><div className="grid gap-4"><div className="grid gap-2"><Label htmlFor="workspace-title">Title</Label><Input id="workspace-title" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Organic chemistry" maxLength={120} /></div><div className="grid gap-2"><Label htmlFor="workspace-description">Description</Label><Textarea id="workspace-description" value={description} onChange={(event) => setDescription(event.target.value)} placeholder="What are you studying?" maxLength={500} /></div><div className="grid grid-cols-2 gap-3"><div className="grid gap-2"><Label htmlFor="workspace-icon">Icon</Label><Input id="workspace-icon" value={icon} onChange={(event) => setIcon(event.target.value)} placeholder="BIO" maxLength={8} /></div><div className="grid gap-2"><Label htmlFor="workspace-model">Model</Label><NativeSelect id="workspace-model" value={model} onChange={(event) => setModel(event.target.value as ChatModel)}><NativeSelectOption value="gpt-4o-mini">GPT-4o mini</NativeSelectOption><NativeSelectOption value="gpt-4o">GPT-4o</NativeSelectOption></NativeSelect></div></div>{error && <p role="alert" className="text-sm text-destructive">{error.message}</p>}</div><DialogFooter><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button disabled={!title.trim() || mutation.isPending} onClick={() => mutation.mutate()}>{mutation.isPending && <LoaderCircle className="animate-spin" />} Create workspace</Button></DialogFooter></DialogContent></Dialog>;
}

export default function WorkspacesPage() {
  const queryClient = useQueryClient();
  const workspaces = useQuery({ queryKey: queryKeys.workspaces, queryFn: () => apiFetch<Workspace[]>("/api/workspaces") });
  const deleteMutation = useMutation({ mutationFn: (id: string) => apiFetch<void>(`/api/workspaces/${id}`, { method: "DELETE" }), onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.workspaces }) });
  return <AppShell><div className="mx-auto max-w-7xl p-5 sm:p-8"><div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end"><div><p className="text-sm font-semibold uppercase tracking-wider text-primary">Your study spaces</p><h1 className="mt-2 font-heading text-3xl font-semibold tracking-tight sm:text-4xl">Workspaces</h1><p className="mt-2 text-muted-foreground">Bring sources together, then ask better questions.</p></div><WorkspaceDialog /></div>{workspaces.isPending && <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"><div className="h-52 animate-pulse rounded-3xl bg-muted" /><div className="h-52 animate-pulse rounded-3xl bg-muted" /></div>}{workspaces.isError && <Card className="mt-10 border-destructive/30"><CardContent className="p-6"><p className="font-medium">Could not load workspaces.</p><p className="mt-1 text-sm text-muted-foreground">{workspaces.error.message}</p><Button className="mt-4" variant="outline" onClick={() => workspaces.refetch()}>Try again</Button></CardContent></Card>}{workspaces.isSuccess && workspaces.data.length === 0 && <Empty className="mt-10 min-h-80 border border-dashed border-border bg-background"><EmptyHeader><EmptyMedia variant="icon"><FolderOpen /></EmptyMedia><EmptyTitle>Create your first workspace</EmptyTitle><EmptyDescription>Start with a subject or project, then add the sources you want to understand.</EmptyDescription></EmptyHeader><WorkspaceDialog /></Empty>}{workspaces.isSuccess && workspaces.data.length > 0 && <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{workspaces.data.map((workspace) => <Card key={workspace.id} className="group border-border bg-background transition-transform hover:-translate-y-1"><CardHeader><div className="flex items-start justify-between gap-3"><div className="flex size-11 items-center justify-center rounded-2xl bg-primary/10 font-heading font-semibold text-primary">{workspace.icon || workspace.title.slice(0, 1).toUpperCase()}</div><Button variant="ghost" size="icon" aria-label={`Delete ${workspace.title}`} onClick={() => { if (window.confirm(`Delete ${workspace.title}?`)) deleteMutation.mutate(workspace.id); }}><Trash2 className="size-4" /></Button></div><CardTitle className="mt-2 line-clamp-1">{workspace.title}</CardTitle><CardDescription className="line-clamp-2 min-h-10">{workspace.description || "No description yet."}</CardDescription></CardHeader><CardContent><Button render={<Link href={`/workspaces/${workspace.id}`} />} variant="outline" className="w-full">Open workspace <ArrowRight /></Button></CardContent></Card>)}</div>}</div></AppShell>;
}
