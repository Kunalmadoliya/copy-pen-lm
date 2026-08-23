"use client";

import { useRef, useState } from "react";
import {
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
  Attachment,
  AttachmentAction,
  AttachmentContent,
  AttachmentDescription,
  AttachmentMedia,
  AttachmentTitle,
} from "@/components/ui/attachment";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { apiFetch, ApiError, queryKeys, type Source } from "@/lib/api";

type SourceMode = "TEXT" | "MARKDOWN" | "PDF" | "WEBSITE" | "YOUTUBE";

export function SourceDialog({ workspaceId }: { workspaceId: string }) {
  const queryClient = useQueryClient();
  const fileInput = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<SourceMode>("TEXT");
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
      setFile(null);
    },
  });
  const error =
    mutation.error instanceof ApiError ? mutation.error : mutation.error;
  const resetFile = () => {
    setFile(null);
    if (fileInput.current) fileInput.current.value = "";
  };
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button>
            <Plus /> Add source
          </Button>
        }
      />
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Add a source</DialogTitle>
          <DialogDescription>
            Bring in material you want CopyPenLM to understand.
          </DialogDescription>
        </DialogHeader>
        <Tabs
          value={mode}
          onValueChange={(value) => setMode(value as SourceMode)}
        >
          <div className="-mx-1 overflow-x-auto px-1 pb-1">
            <TabsList className="flex h-auto w-max min-w-full gap-1 rounded-2xl p-1">
            <TabsTrigger value="TEXT" className="h-10 min-w-20 shrink-0 px-3 text-xs whitespace-nowrap">
              <Type /> Text
            </TabsTrigger>
            <TabsTrigger value="MARKDOWN" className="h-10 min-w-28 shrink-0 px-3 text-xs whitespace-nowrap">
              <FileText /> Markdown
            </TabsTrigger>
            <TabsTrigger value="PDF" className="h-10 min-w-20 shrink-0 px-3 text-xs whitespace-nowrap">
              <Upload /> PDF
            </TabsTrigger>
            <TabsTrigger value="WEBSITE" className="h-10 min-w-24 shrink-0 px-3 text-xs whitespace-nowrap">
              <Globe2 /> Website
            </TabsTrigger>
            <TabsTrigger value="YOUTUBE" className="h-10 min-w-24 shrink-0 px-3 text-xs whitespace-nowrap">
              <Play /> YouTube
            </TabsTrigger>
            </TabsList>
          </div>
          <div className="mt-5">
            <TabsContent value="TEXT">
              <TextForm
                title={title}
                setTitle={setTitle}
                content={content}
                setContent={setContent}
                placeholder="Paste your notes here..."
              />
            </TabsContent>
            <TabsContent value="MARKDOWN">
              <TextForm
                title={title}
                setTitle={setTitle}
                content={content}
                setContent={setContent}
                placeholder="# Heading\n\nPaste Markdown here..."
              />
            </TabsContent>
            <TabsContent value="PDF">
              <div className="grid gap-3">
                <Label>PDF file</Label>
                {file ? (
                  <Attachment state="idle" className="w-full">
                    <AttachmentMedia>
                      <FileText />
                    </AttachmentMedia>
                    <AttachmentContent>
                      <AttachmentTitle>{file.name}</AttachmentTitle>
                      <AttachmentDescription>
                        {Math.round(file.size / 1024)} KB
                      </AttachmentDescription>
                    </AttachmentContent>
                    <AttachmentAction
                      aria-label="Remove selected PDF"
                      onClick={resetFile}
                    >
                      <X />
                    </AttachmentAction>
                  </Attachment>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInput.current?.click()}
                    className="flex min-h-36 flex-col items-center justify-center gap-3 rounded-3xl border border-dashed border-border bg-muted/40 px-5 text-sm text-muted-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
                  >
                    <Upload className="size-6 text-primary" />
                    <span>Choose a PDF up to 10 MiB</span>
                  </button>
                )}
                <input
                  ref={fileInput}
                  type="file"
                  accept="application/pdf"
                  className="sr-only"
                  onChange={(event) => setFile(event.target.files?.[0] || null)}
                />
                <div className="grid gap-2">
                  <Label htmlFor="pdf-title">
                    Title{" "}
                    <span className="font-normal text-muted-foreground">
                      (optional)
                    </span>
                  </Label>
                  <Input
                    id="pdf-title"
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    placeholder="Lecture notes"
                    maxLength={200}
                  />
                </div>
              </div>
            </TabsContent>
            <TabsContent value="WEBSITE">
              <UrlForm
                label="Website URL"
                value={url}
                setValue={setUrl}
                title={title}
                setTitle={setTitle}
                placeholder="https://example.com/article"
              />
            </TabsContent>
            <TabsContent value="YOUTUBE">
              <UrlForm
                label="YouTube URL"
                value={url}
                setValue={setUrl}
                title={title}
                setTitle={setTitle}
                placeholder="https://youtube.com/watch?v=..."
              />
            </TabsContent>
          </div>
        </Tabs>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error.message}
          </p>
        )}
        <Button
          className="mt-5 w-full"
          disabled={
            mutation.isPending ||
            (mode === "PDF"
              ? !file
              : mode === "TEXT" || mode === "MARKDOWN"
                ? !title.trim() || !content.trim()
                : !url.trim())
          }
          onClick={() => mutation.mutate()}
        >
          {mutation.isPending && <LoaderCircle className="animate-spin" />} Add{" "}
          {mode === "PDF"
            ? "PDF"
            : mode === "WEBSITE"
              ? "website"
              : mode === "YOUTUBE"
                ? "video"
                : "source"}
        </Button>
      </DialogContent>
    </Dialog>
  );
}

function TextForm({
  title,
  setTitle,
  content,
  setContent,
  placeholder,
}: {
  title: string;
  setTitle: (value: string) => void;
  content: string;
  setContent: (value: string) => void;
  placeholder: string;
}) {
  return (
    <div className="grid gap-4">
      <div className="grid gap-2">
        <Label htmlFor="source-title">Title</Label>
        <Input
          id="source-title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Chapter notes"
          maxLength={200}
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="source-content">Content</Label>
        <Textarea
          id="source-content"
          value={content}
          onChange={(event) => setContent(event.target.value)}
          placeholder={placeholder}
          className="min-h-44"
        />
      </div>
    </div>
  );
}

function UrlForm({
  label,
  value,
  setValue,
  title,
  setTitle,
  placeholder,
}: {
  label: string;
  value: string;
  setValue: (value: string) => void;
  title: string;
  setTitle: (value: string) => void;
  placeholder: string;
}) {
  return (
    <div className="grid gap-4">
      <div className="grid gap-2">
        <Label htmlFor="source-url">{label}</Label>
        <Input
          id="source-url"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder={placeholder}
          type="url"
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="import-title">
          Title{" "}
          <span className="font-normal text-muted-foreground">(optional)</span>
        </Label>
        <Input
          id="import-title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="A useful display title"
          maxLength={200}
        />
      </div>
    </div>
  );
}
