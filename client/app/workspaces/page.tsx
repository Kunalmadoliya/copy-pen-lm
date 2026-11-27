"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FolderOpen, LoaderCircle, Plus, Trash2 } from "lucide-react";

import { AppShell } from "@/components/app-shell";
import {
  Button,
  EmptyState,
  ErrorNote,
  Field,
  Input,
  Modal,
  PageHeader,
  Select,
  Skeleton,
  Textarea,
} from "@/components/kit";
import {
  apiFetch,
  ApiError,
  type ChatModel,
  type Workspace,
  queryKeys,
} from "@/lib/api";

/** Copy-cover colours. A workspace keeps the same one based on its id. */
const covers = ["#2340a0", "#7a2e3a", "#23614a", "#8a5a1c", "#3d3f8f", "#4f5d2a"];

function coverFor(id: string) {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return covers[hash % covers.length];
}

function NewWorkspaceButton({ label = "New workspace" }: { label?: string }) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [icon, setIcon] = useState("");
  const [model, setModel] = useState<ChatModel>("gpt-4o-mini");
  const mutation = useMutation({
    mutationFn: () =>
      apiFetch<Workspace>("/api/workspaces", {
        method: "POST",
        body: JSON.stringify({
          title,
          description: description || undefined,
          icon: icon || undefined,
          defaultModel: model,
        }),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.workspaces });
      setOpen(false);
      setTitle("");
      setDescription("");
      setIcon("");
    },
  });
  const error = mutation.error instanceof ApiError ? mutation.error : null;
  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Plus /> {label}
      </Button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Create a workspace"
        description="One subject, course or project per workspace keeps answers focused."
      >
        <form
          className="grid gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (title.trim() && !mutation.isPending) mutation.mutate();
          }}
        >
          <Field label="Subject or title" htmlFor="workspace-title">
            <Input
              id="workspace-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="e.g. Organic chemistry"
              maxLength={120}
              autoFocus
            />
          </Field>
          <Field label="What are you studying?" htmlFor="workspace-description" optional>
            <Textarea
              id="workspace-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Semester 5 end-term, units 1 to 4"
              maxLength={500}
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Short label" htmlFor="workspace-icon" optional hint="Up to 8 characters">
              <Input
                id="workspace-icon"
                value={icon}
                onChange={(event) => setIcon(event.target.value)}
                placeholder="CHEM"
                maxLength={8}
              />
            </Field>
            <Field label="AI model" htmlFor="workspace-model" hint="Mini is faster; 4o is more careful">
              <Select
                id="workspace-model"
                value={model}
                onChange={(event) => setModel(event.target.value as ChatModel)}
              >
                <option value="gpt-4o-mini">GPT-4o mini</option>
                <option value="gpt-4o">GPT-4o</option>
              </Select>
            </Field>
          </div>
          {error && (
            <p role="alert" className="text-sm text-danger">
              {error.message}
            </p>
          )}
          <div className="mt-2 flex justify-end gap-2 border-t border-line pt-4">
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={!title.trim() || mutation.isPending}>
              {mutation.isPending && <LoaderCircle className="animate-spin" />}
              Create workspace
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}

function WorkspaceCover({
  workspace,
  onDelete,
  deleting,
}: {
  workspace: Workspace;
  onDelete: () => void;
  deleting: boolean;
}) {
  const cover = coverFor(workspace.id);
  return (
    <li className="group relative">
      <Link
        href={`/workspaces/${workspace.id}`}
        className="relative flex h-60 flex-col justify-between overflow-hidden rounded-r-lg rounded-l-sm p-5 text-white shadow-[0_18px_36px_-24px_rgb(15_21_41/0.7)] transition-transform duration-200 group-hover:-translate-y-1 focus-visible:-translate-y-1"
        style={{ backgroundColor: cover }}
      >
        {/* spine */}
        <span
          aria-hidden="true"
          className="absolute inset-y-0 left-0 w-3 bg-black/20"
        />
        <span className="ml-3 font-heading text-sm font-bold tracking-wide text-white/80">
          {workspace.icon || workspace.title.slice(0, 3).toUpperCase()}
        </span>

        {/* name label sticker */}
        <span className="ml-3 block rounded-md bg-[#fbfcfe] px-4 py-3 text-[#1e2230] shadow-sm">
          <span className="flex items-baseline gap-2 border-b border-[#d5e1f3] pb-1">
            <span className="text-[11px] text-[#5b6276]">Subject</span>
            <span className="ink-hand line-clamp-1 text-lg leading-7 text-[#2340a0]">
              {workspace.title}
            </span>
          </span>
          <span className="mt-1.5 line-clamp-2 block min-h-10 text-xs leading-5 text-[#5b6276]">
            {workspace.description || "No description yet"}
          </span>
        </span>
      </Link>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={`Delete ${workspace.title}`}
        disabled={deleting}
        onClick={onDelete}
        className="absolute right-3 top-3 text-white/70 opacity-0 hover:bg-white/15 hover:text-white focus-visible:opacity-100 group-hover:opacity-100"
      >
        <Trash2 />
      </Button>
    </li>
  );
}

export default function WorkspacesPage() {
  const queryClient = useQueryClient();
  const workspaces = useQuery({
    queryKey: queryKeys.workspaces,
    queryFn: () => apiFetch<Workspace[]>("/api/workspaces"),
  });
  const deleteMutation = useMutation({
    mutationFn: (id: string) =>
      apiFetch<void>(`/api/workspaces/${id}`, { method: "DELETE" }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.workspaces }),
  });
  return (
    <AppShell>
      <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8 sm:py-12">
        <PageHeader
          title="Workspaces"
          description="One per subject. Open one to add sources, ask questions and make revision material."
          action={<NewWorkspaceButton />}
        />
        {workspaces.isPending && (
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <Skeleton className="h-60" />
            <Skeleton className="h-60" />
            <Skeleton className="hidden h-60 lg:block" />
          </div>
        )}
        {workspaces.isError && (
          <ErrorNote
            className="mt-10"
            title="Workspaces didn't load."
            message={workspaces.error.message}
            action={
              <Button variant="outline" onClick={() => workspaces.refetch()}>
                Try again
              </Button>
            }
          />
        )}
        {workspaces.isSuccess && workspaces.data.length === 0 && (
          <EmptyState
            className="mt-10 min-h-80"
            icon={<FolderOpen />}
            title="Make your first workspace"
            action={<NewWorkspaceButton label="Create workspace" />}
          >
            Start with the subject you have an exam in next, then add the notes
            and lectures for it.
          </EmptyState>
        )}
        {workspaces.isSuccess && workspaces.data.length > 0 && (
          <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {workspaces.data.map((workspace) => (
              <WorkspaceCover
                key={workspace.id}
                workspace={workspace}
                deleting={deleteMutation.isPending}
                onDelete={() => {
                  if (
                    window.confirm(
                      `Delete "${workspace.title}"? Its sources, chats and study material will be deleted too.`,
                    )
                  )
                    deleteMutation.mutate(workspace.id);
                }}
              />
            ))}
          </ul>
        )}
        {deleteMutation.error && (
          <p role="alert" className="mt-4 text-sm text-danger">
            {deleteMutation.error.message}
          </p>
        )}
      </div>
    </AppShell>
  );
}
