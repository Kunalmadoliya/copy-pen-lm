"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Brain, LoaderCircle, Pencil, Trash2 } from "lucide-react";

import { AppShell } from "@/components/app-shell";
import {
  Button,
  EmptyState,
  ErrorNote,
  Input,
  PageHeader,
  Skeleton,
  Tag,
} from "@/components/kit";
import { apiFetch, ApiError, queryKeys, type Memory } from "@/lib/api";

export default function MemoryPage() {
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState("");
  const memories = useQuery({
    queryKey: queryKeys.memory,
    queryFn: () => apiFetch<Memory[]>("/api/memory"),
  });
  const create = useMutation({
    mutationFn: () =>
      apiFetch<Memory>("/api/memory", {
        method: "POST",
        body: JSON.stringify({ memory: draft }),
      }),
    onSuccess: async () => {
      setDraft("");
      await queryClient.invalidateQueries({ queryKey: queryKeys.memory });
    },
  });
  const update = useMutation({
    mutationFn: ({ id, memory }: { id: string; memory: string }) =>
      apiFetch<Memory>(`/api/memory/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ memory }),
      }),
    onSuccess: async () => {
      setEditing(null);
      await queryClient.invalidateQueries({ queryKey: queryKeys.memory });
    },
  });
  const remove = useMutation({
    mutationFn: (id: string) =>
      apiFetch<void>(`/api/memory/${id}`, { method: "DELETE" }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.memory }),
  });
  const actionError = update.error || remove.error;

  return (
    <AppShell>
      <div className="mx-auto max-w-3xl px-5 py-8 sm:px-8 sm:py-12">
        <PageHeader
          title="Memory"
          description="What Copy Pen LM knows about you across every workspace. It learns some of this from your chats; you can add, fix or remove anything here."
        />

        <form
          className="mt-8 flex flex-col gap-3 sm:flex-row"
          onSubmit={(event) => {
            event.preventDefault();
            if (draft.trim() && !create.isPending) create.mutate();
          }}
        >
          <label htmlFor="new-memory" className="sr-only">
            New memory
          </label>
          <Input
            id="new-memory"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="e.g. I'm preparing for GATE CSE and prefer short answers"
            maxLength={2000}
            className="h-11"
          />
          <Button
            type="submit"
            size="lg"
            className="h-11"
            disabled={!draft.trim() || create.isPending}
          >
            {create.isPending && <LoaderCircle className="animate-spin" />}
            Save memory
          </Button>
        </form>
        {create.error && (
          <p role="alert" className="mt-3 text-sm text-danger">
            {create.error.message}
          </p>
        )}

        {memories.isPending && (
          <div className="mt-8 grid gap-3">
            <Skeleton className="h-16" />
            <Skeleton className="h-16" />
          </div>
        )}
        {memories.isError && (
          <ErrorNote
            className="mt-8"
            title="Memories didn't load."
            message={memories.error.message}
            action={
              <Button variant="outline" onClick={() => memories.refetch()}>
                Try again
              </Button>
            }
          />
        )}
        {memories.isSuccess && memories.data.length === 0 && (
          <EmptyState className="mt-8 min-h-60" icon={<Brain />} title="Nothing remembered yet">
            Save something above, or just chat in a workspace. If nothing
            appears after that, memory may not be set up on the server.
          </EmptyState>
        )}
        {memories.isSuccess && memories.data.length > 0 && (
          <ol className="mt-8 border-t border-line">
            {memories.data.map((memory) => (
              <li
                key={memory.id}
                className="group flex min-h-14 items-start gap-4 border-b border-line py-3.5"
              >
                {editing === memory.id ? (
                  <form
                    className="flex w-full flex-col gap-2 sm:flex-row"
                    onSubmit={(event) => {
                      event.preventDefault();
                      if (editDraft.trim())
                        update.mutate({ id: memory.id, memory: editDraft });
                    }}
                  >
                    <label htmlFor={`edit-${memory.id}`} className="sr-only">
                      Edit memory
                    </label>
                    <Input
                      id={`edit-${memory.id}`}
                      value={editDraft}
                      onChange={(event) => setEditDraft(event.target.value)}
                      maxLength={2000}
                      autoFocus
                    />
                    <div className="flex gap-2">
                      <Button type="submit" disabled={!editDraft.trim() || update.isPending}>
                        {update.isPending && <LoaderCircle className="animate-spin" />}
                        Save
                      </Button>
                      <Button variant="ghost" onClick={() => setEditing(null)}>
                        Cancel
                      </Button>
                    </div>
                  </form>
                ) : (
                  <>
                    <div className="min-w-0 flex-1">
                      <p className="leading-7">{memory.memory}</p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        <Tag tone={memory.source === "manual" ? "ink" : "highlight"}>
                          {memory.source === "manual" ? "Added by you" : "Learned from chat"}
                        </Tag>
                        {memory.categories.map((category) => (
                          <Tag key={category}>{category}</Tag>
                        ))}
                      </div>
                    </div>
                    <div className="flex shrink-0 gap-1 opacity-100 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        aria-label="Edit memory"
                        onClick={() => {
                          setEditing(memory.id);
                          setEditDraft(memory.memory);
                        }}
                      >
                        <Pencil />
                      </Button>
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        aria-label="Delete memory"
                        onClick={() => {
                          if (window.confirm("Delete this memory?"))
                            remove.mutate(memory.id);
                        }}
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  </>
                )}
              </li>
            ))}
          </ol>
        )}
        {actionError && (
          <p role="alert" className="mt-4 text-sm text-danger">
            {actionError instanceof ApiError
              ? actionError.message
              : "That change didn't save. Try again."}
          </p>
        )}
      </div>
    </AppShell>
  );
}
