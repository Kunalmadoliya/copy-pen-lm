"use client";

import { useRef, useState } from "react";
import {
  FileCode2,
  FileText,
  Globe2,
  LoaderCircle,
  Play,
  Plus,
  Type,
  Upload,
  X,
} from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import {
  Button,
  Field,
  Input,
  Modal,
  Segmented,
  Textarea,
  type ButtonVariant,
} from "@/components/kit";
import { apiFetch, type Source } from "@/lib/api";

type SourceMode = "TEXT" | "MARKDOWN" | "PDF" | "WEBSITE" | "YOUTUBE";

const modes = [
  { value: "PDF" as const, label: "PDF", icon: <Upload /> },
  { value: "WEBSITE" as const, label: "Website", icon: <Globe2 /> },
  { value: "YOUTUBE" as const, label: "YouTube", icon: <Play /> },
  { value: "TEXT" as const, label: "Text", icon: <Type /> },
  { value: "MARKDOWN" as const, label: "Markdown", icon: <FileCode2 /> },
];

const submitLabel: Record<SourceMode, string> = {
  PDF: "Add PDF",
  WEBSITE: "Add website",
  YOUTUBE: "Add video",
  TEXT: "Add notes",
  MARKDOWN: "Add notes",
};

export function SourceDialog({
  workspaceId,
  variant = "ink",
  className,
}: {
  workspaceId: string;
  variant?: ButtonVariant;
  className?: string;
}) {
  const queryClient = useQueryClient();
  const fileInput = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<SourceMode>("PDF");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [url, setUrl] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const mutation = useMutation({
    mutationFn: async () => {
      let path = `/api/workspaces/${workspaceId}/sources`;
      let body: BodyInit;
      if (mode === "PDF") {
        if (!file) throw new Error("Choose a PDF first.");
        const form = new FormData();
        form.append("file", file);
        if (title.trim()) form.append("title", title.trim());
        path += "/upload";
        body = form;
      } else if (mode === "WEBSITE") {
        path += "/import/website";
        body = JSON.stringify({ url, title: title || undefined });
      } else if (mode === "YOUTUBE") {
        path += "/import/youtube";
        body = JSON.stringify({ url, title: title || undefined });
      } else {
        body = JSON.stringify({ type: mode, title, content });
      }
      return apiFetch<Source>(path, { method: "POST", body });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["workspaces", workspaceId, "sources"],
      });
      setOpen(false);
      setTitle("");
      setContent("");
      setUrl("");
      resetFile();
    },
  });
  const resetFile = () => {
    setFile(null);
    if (fileInput.current) fileInput.current.value = "";
  };
  const canSubmit =
    !mutation.isPending &&
    (mode === "PDF"
      ? Boolean(file)
      : mode === "TEXT" || mode === "MARKDOWN"
        ? Boolean(title.trim() && content.trim())
        : Boolean(url.trim()));

  return (
    <>
      <Button variant={variant} className={className} onClick={() => setOpen(true)}>
        <Plus /> Add source
      </Button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Add a source"
        description="Anything you add is read in the background. You can chat once it shows Ready."
        className="sm:w-[min(94vw,38rem)]"
      >
        <form
          className="grid gap-5"
          onSubmit={(event) => {
            event.preventDefault();
            if (canSubmit) mutation.mutate();
          }}
        >
          <Segmented
            label="Source type"
            value={mode}
            onChange={(value) => {
              setMode(value);
              mutation.reset();
            }}
            options={modes}
          />

          {mode === "PDF" && (
            <div className="grid gap-4">
              <div className="grid gap-1.5">
                <span className="text-sm font-medium">PDF file</span>
                {file ? (
                  <div className="flex items-center gap-3 rounded-lg border border-line bg-wash px-3 py-2.5">
                    <FileText className="size-5 shrink-0 text-ink" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{file.name}</p>
                      <p className="text-xs text-pencil">
                        {Math.max(1, Math.round(file.size / 1024))} KB
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Remove selected PDF"
                      onClick={resetFile}
                    >
                      <X />
                    </Button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInput.current?.click()}
                    className="ruled flex min-h-36 flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-graphite/25 px-5 text-sm text-pencil transition-colors hover:border-ink/50 hover:text-graphite"
                  >
                    <Upload className="size-6 text-ink" />
                    <span className="font-medium text-graphite">Choose a PDF</span>
                    <span className="text-xs">Up to 10 MB. Scanned pages without text won&rsquo;t work.</span>
                  </button>
                )}
                <input
                  ref={fileInput}
                  type="file"
                  accept="application/pdf"
                  className="sr-only"
                  tabIndex={-1}
                  onChange={(event) => setFile(event.target.files?.[0] || null)}
                />
              </div>
              <Field label="Title" htmlFor="pdf-title" optional>
                <Input
                  id="pdf-title"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="Unit 3 lecture notes"
                  maxLength={200}
                />
              </Field>
            </div>
          )}

          {(mode === "WEBSITE" || mode === "YOUTUBE") && (
            <div className="grid gap-4">
              <Field
                label={mode === "WEBSITE" ? "Page link" : "Video link"}
                htmlFor="source-url"
                hint={
                  mode === "YOUTUBE"
                    ? "The video needs captions; that's what gets read."
                    : "Articles and docs pages work best."
                }
              >
                <Input
                  id="source-url"
                  value={url}
                  onChange={(event) => setUrl(event.target.value)}
                  placeholder={
                    mode === "WEBSITE"
                      ? "https://example.com/article"
                      : "https://youtube.com/watch?v=..."
                  }
                  type="url"
                />
              </Field>
              <Field label="Title" htmlFor="import-title" optional>
                <Input
                  id="import-title"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="A name you'll recognise"
                  maxLength={200}
                />
              </Field>
            </div>
          )}

          {(mode === "TEXT" || mode === "MARKDOWN") && (
            <div className="grid gap-4">
              <Field label="Title" htmlFor="source-title">
                <Input
                  id="source-title"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="Chapter 2 notes"
                  maxLength={200}
                />
              </Field>
              <Field label={mode === "TEXT" ? "Notes" : "Markdown"} htmlFor="source-content">
                <Textarea
                  id="source-content"
                  value={content}
                  onChange={(event) => setContent(event.target.value)}
                  placeholder={
                    mode === "TEXT"
                      ? "Paste or type your notes here"
                      : "# Heading\n\nPaste Markdown here"
                  }
                  className="min-h-44"
                />
              </Field>
            </div>
          )}

          {mutation.error && (
            <p role="alert" className="text-sm text-danger">
              {mutation.error.message}
            </p>
          )}

          <div className="flex justify-end gap-2 border-t border-line pt-4">
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={!canSubmit}>
              {mutation.isPending && <LoaderCircle className="animate-spin" />}
              {submitLabel[mode]}
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
