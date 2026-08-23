"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { DefaultChatTransport, type UIMessage } from "ai";
import { useChat } from "@ai-sdk/react";
import {
  ArrowLeft,
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Clock3,
  FileCode2,
  FileText,
  Globe2,
  LoaderCircle,
  Menu,
  MessageCircle,
  Network,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  RotateCcw,
  Send,
  Sparkles,
  Square,
  Trash2,
  Type,
  Upload,
  X,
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
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@/components/ui/hover-card";
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item";
import {
  Message,
  MessageAvatar,
  MessageContent,
  MessageGroup,
} from "@/components/ui/message";
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@/components/ui/message-scroller";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import {
  apiFetch,
  API_URL,
  ApiError,
  queryKeys,
  type Artifact,
  type Source,
  type SourceStatus,
  type SourceType,
  type Workspace,
} from "@/lib/api";

const sourceIcons: Record<SourceType, typeof FileText> = {
  PDF: FileText,
  WEBSITE: Globe2,
  YOUTUBE: Upload,
  TEXT: Type,
  MARKDOWN: FileCode2,
};
const statuses: Record<SourceStatus, string> = {
  PENDING: "Pending",
  PROCESSING: "Processing",
  READY: "Ready",
  FAILED: "Failed",
};
const artifactTypes = [
  {
    type: "SUMMARY",
    label: "Summary",
    description: "A focused overview",
    icon: FileText,
  },
  {
    type: "TAKEAWAYS",
    label: "Takeaways",
    description: "Key points to remember",
    icon: Check,
  },
  {
    type: "FLASHCARDS",
    label: "Flashcards",
    description: "Front and back cards",
    icon: BookOpen,
  },
  {
    type: "QUIZ",
    label: "Quiz",
    description: "Questions for review",
    icon: CircleAlert,
  },
  {
    type: "MINDMAP",
    label: "Mind map",
    description: "Connected concepts",
    icon: Network,
  },
  {
    type: "REPORT",
    label: "Report",
    description: "A structured write-up",
    icon: FileText,
  },
] as const;

type ArtifactType = (typeof artifactTypes)[number]["type"];
type Citation = {
  sourceId: string;
  sourceTitle: string;
  sourceType: string;
  chunkIndex?: number;
  page?: number;
  excerpt: string;
  score?: number;
};

type MessageWithCitations = UIMessage & { citations?: Citation[] };

function StatusBadge({ status }: { status: SourceStatus }) {
  const Icon =
    status === "READY"
      ? Check
      : status === "FAILED"
        ? CircleAlert
        : status === "PROCESSING"
          ? LoaderCircle
          : Clock3;
  return (
    <Badge
      variant="outline"
      className={
        status === "READY"
          ? "border-primary/40 text-primary"
          : status === "FAILED"
            ? "border-destructive/40 text-destructive"
            : "text-muted-foreground"
      }
    >
      <Icon className={status === "PROCESSING" ? "animate-spin" : ""} />
      {statuses[status]}
    </Badge>
  );
}

function SourcePanel({
  workspaceId,
  sources,
  selected,
  setSelected,
  focusSource,
  onClose,
}: {
  workspaceId: string;
  sources: Source[];
  selected: string[];
  setSelected: (ids: string[]) => void;
  focusSource: string | null;
  onClose?: () => void;
}) {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex flex-col gap-3 border-b border-border px-4 py-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            Workspace sources
          </p>
          <h2 className="mt-1 whitespace-nowrap font-heading text-lg font-semibold">
            Your material
          </h2>
          </div>
          {onClose && <Button variant="ghost" size="icon-sm" aria-label="Hide sources panel" onClick={onClose}><PanelLeftClose /></Button>}
        </div>
        <SourceDialog workspaceId={workspaceId} />
      </div>
      <div className="border-b border-border px-4 py-3 text-xs text-muted-foreground">
        {selected.length > 0
          ? `${selected.length} selected for tools`
          : `${sources.filter((source) => source.status === "READY").length} ready sources`}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        {sources.length === 0 ? (
          <Empty className="min-h-60 border border-dashed border-border">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <FileText />
              </EmptyMedia>
              <EmptyTitle>No sources yet</EmptyTitle>
              <EmptyDescription>
                Add material to ground your answers.
              </EmptyDescription>
            </EmptyHeader>
            <SourceDialog workspaceId={workspaceId} />
          </Empty>
        ) : (
          <ItemGroup>
            {sources.map((source) => {
              const Icon = sourceIcons[source.type];
              const isSelected = selected.includes(source.id);
              return (
                <Item
                  key={source.id}
                  variant={isSelected ? "muted" : "outline"}
                  size="sm"
                  className={
                    focusSource === source.id ? "ring-2 ring-primary" : ""
                  }
                >
                  <input
                    type="checkbox"
                    aria-label={`Use ${source.title} for artifacts`}
                    checked={isSelected}
                    disabled={source.status !== "READY"}
                    onChange={() =>
                      setSelected(
                        isSelected
                          ? selected.filter((id) => id !== source.id)
                          : [...selected, source.id],
                      )
                    }
                    className="size-4 accent-primary"
                  />
                  <ItemMedia variant="icon">
                    <Icon className="size-4 text-primary" />
                  </ItemMedia>
                  <ItemContent>
                    <ItemTitle>{source.title}</ItemTitle>
                    <ItemDescription>
                      {source.type} · <StatusBadge status={source.status} />
                    </ItemDescription>
                  </ItemContent>
                  <Link
                    href={`/workspaces/${workspaceId}/sources/${source.id}`}
                    aria-label={`Open ${source.title}`}
                    className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    <ChevronDown className="size-4 -rotate-90" />
                  </Link>
                </Item>
              );
            })}
          </ItemGroup>
        )}
      </div>
    </div>
  );
}

function ChatPanel({
  workspaceId,
  sources,
  selectedSource,
  setSelectedSource,
  sourcesOpen,
  setSourcesOpen,
}: {
  workspaceId: string;
  sources: Source[];
  selectedSource: string | null;
  setSelectedSource: (id: string | null) => void;
  sourcesOpen: boolean;
  setSourcesOpen: (open: boolean) => void;
}) {
  const [conversationId, setConversationId] = useState<string | undefined>();
  const [webSearch, setWebSearch] = useState(false);
  const [input, setInput] = useState("");
  const [historyLoading, setHistoryLoading] = useState(false);
  const hydratedHistory = useRef(false);
  const queryClient = useQueryClient();
  const readyCount = sources.filter(
    (source) => source.status === "READY",
  ).length;
  const conversations = useQuery({
    queryKey: queryKeys.conversations(workspaceId),
    queryFn: () =>
      apiFetch<Array<{ id: string; title: string | null; updatedAt: string }>>(
        `/api/workspaces/${workspaceId}/conversations`,
      ),
  });
  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: `${API_URL}/api/workspaces/${workspaceId}/chat`,
        credentials: "include",
        fetch: async (input, init) => {
          const response = await fetch(input, init);
          const id = response.headers.get("X-Conversation-Id");
          if (id && !conversationId) {
            setConversationId(id);
            void queryClient.invalidateQueries({ queryKey: queryKeys.conversations(workspaceId) });
          }
          return response;
        },
        prepareSendMessagesRequest: ({ messages, body }) => ({
          body: {
            ...(body as Record<string, unknown>),
            conversationId,
            messages,
            webSearch,
          },
        }),
      }),
    [conversationId, queryClient, webSearch, workspaceId],
  );
  const { messages, setMessages, sendMessage, status, stop, error } = useChat({ transport });
  useEffect(() => {
    if (hydratedHistory.current || conversations.isPending || !conversations.data?.length) return;
    hydratedHistory.current = true;
    const latest = [...conversations.data].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
    setHistoryLoading(true);
    void apiFetch<Array<{ id: string; role: "USER" | "ASSISTANT"; content: string; citations: unknown }>>(
      `/api/workspaces/${workspaceId}/conversations/${latest.id}/messages`,
    ).then((history) => {
      setConversationId(latest.id);
      setMessages(history.map((message) => ({
        id: message.id,
        role: message.role === "USER" ? "user" : "assistant",
        parts: [{ type: "text", text: message.content }],
        citations: Array.isArray(message.citations) ? message.citations as Citation[] : undefined,
      } as MessageWithCitations)));
    }).catch(() => undefined).finally(() => setHistoryLoading(false));
  }, [conversations.data, conversations.isPending, setMessages, workspaceId]);
  const submit = async () => {
    const text = input.trim();
    if (
      !text ||
      readyCount === 0 ||
      status === "streaming" ||
      status === "submitted"
    )
      return;
    setInput("");
    await sendMessage({ text });
  };
  const getText = (message: UIMessage) =>
    message.parts
      .filter((part) => part.type === "text")
      .map((part) => part.text)
      .join("");
  return (
    <div className="flex h-full min-h-0 flex-col bg-background">
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-border px-4 sm:px-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            Study chat
          </p>
          <h2 className="mt-1 font-heading text-lg font-semibold">
            Ask your sources
          </h2>
        </div>
        <div className="flex items-center gap-2">
          {!sourcesOpen && <Button variant="ghost" size="icon-sm" aria-label="Show sources panel" onClick={() => setSourcesOpen(true)}><PanelLeftOpen /></Button>}
          <Button
            variant={webSearch ? "secondary" : "ghost"}
            size="sm"
            onClick={() => setWebSearch(!webSearch)}
          >
            Web search
          </Button>
          <Popover>
            <PopoverTrigger render={<Button variant="outline" size="sm">History</Button>} />
            <PopoverContent align="end">
              <PopoverHeader>
                <PopoverTitle>Conversation history</PopoverTitle>
                <PopoverDescription>Open a previous discussion or start fresh.</PopoverDescription>
              </PopoverHeader>
              <Button variant="secondary" size="sm" onClick={() => { setConversationId(undefined); setMessages([]); }}>
                New chat
              </Button>
              {conversations.isPending ? <p className="text-xs text-muted-foreground">Loading...</p> : conversations.isError ? <p className="text-xs text-destructive">{conversations.error.message}</p> : conversations.data.length === 0 ? <p className="text-xs text-muted-foreground">No conversations yet.</p> : <div className="grid max-h-56 gap-1 overflow-y-auto">{conversations.data.map((conversation) => <Button key={conversation.id} variant="ghost" className="h-auto justify-start whitespace-normal text-left" onClick={async () => { const history = await apiFetch<Array<{ id: string; role: "USER" | "ASSISTANT"; content: string; citations: unknown }>>(`/api/workspaces/${workspaceId}/conversations/${conversation.id}/messages`); setConversationId(conversation.id); setMessages(history.map((message) => ({ id: message.id, role: message.role === "USER" ? "user" : "assistant", parts: [{ type: "text", text: message.content }], citations: Array.isArray(message.citations) ? message.citations as Citation[] : undefined } as MessageWithCitations))); }}>{conversation.title || "Untitled conversation"}</Button>)}</div>}
            </PopoverContent>
          </Popover>
        </div>
      </div>
      <MessageScrollerProvider>
        <MessageScroller className="min-h-0 flex-1">
          <MessageScrollerViewport>
            <MessageScrollerContent className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
              <MessageScrollerItem scrollAnchor>
                {historyLoading ? (
                  <div className="flex min-h-88 items-center justify-center text-sm text-muted-foreground"><LoaderCircle className="mr-2 size-4 animate-spin" />Restoring your latest chat...</div>
                ) : messages.length === 0 ? (
                  <Empty className="min-h-88">
                    <EmptyHeader>
                      <EmptyMedia variant="icon">
                        <MessageCircle />
                      </EmptyMedia>
                      <EmptyTitle>Ask something about your sources</EmptyTitle>
                      <EmptyDescription>
                        {readyCount > 0
                          ? "Your answers will be grounded in the sources marked Ready."
                          : "Add and process a source before starting a chat."}
                      </EmptyDescription>
                    </EmptyHeader>
                  </Empty>
                ) : (
                  <MessageGroup className="gap-8">
                    {messages.map((message) => {
                      const isUser = message.role === "user";
                      const messageWithCitations = message as MessageWithCitations;
                      const text = getText(message);
                      const parts = text.split(/(\[\d+\])/g);
                      return (
                        <Message key={message.id} align={isUser ? "end" : "start"} className="gap-4">
                          {!isUser && (
                            <MessageAvatar className="mt-0.5 shrink-0">
                              <span className="flex size-8 items-center justify-center rounded-full border border-border bg-background shadow-sm">
                                <Sparkles className="size-4 text-primary" />
                              </span>
                            </MessageAvatar>
                          )}
                          <MessageContent className={isUser ? "max-w-[75%]" : "min-w-0 flex-1"}>
                            <div className={`text-[15px] leading-relaxed ${isUser ? "rounded-3xl bg-secondary px-5 py-3 text-secondary-foreground" : "py-1.5 text-foreground"}`}>
                              {isUser ? (
                                text
                              ) : (
                                parts.map((part, index) => {
                                  const match = part.match(/^\[(\d+)\]$/);
                                  if (!match)
                                    return <span key={`${message.id}-${index}`}>{part}</span>;
                                  const citation = messageWithCitations.citations?.[Number(match[1]) - 1];
                                  return citation ? (
                                    <HoverCard key={`${message.id}-${index}`}>
                                      <HoverCardTrigger
                                        render={
                                          <button
                                            type="button"
                                            onClick={() => setSelectedSource(citation.sourceId)}
                                            className="mx-0.5 align-super text-[11px] font-bold text-primary underline decoration-dotted underline-offset-2"
                                          >
                                            {part}
                                          </button>
                                        }
                                      />
                                      <HoverCardContent className="w-72">
                                        <p className="font-medium">{citation.sourceTitle}</p>
                                        <p className="mt-1 text-xs text-muted-foreground">
                                          {citation.page ? `Page ${citation.page} · ` : ""}
                                          {citation.excerpt}
                                        </p>
                                      </HoverCardContent>
                                    </HoverCard>
                                  ) : (
                                    <span key={`${message.id}-${index}`}>{part}</span>
                                  );
                                })
                              )}
                            </div>
                          </MessageContent>
                        </Message>
                      );
                    })}
                  </MessageGroup>
                )}
              </MessageScrollerItem>
            </MessageScrollerContent>
          </MessageScrollerViewport>
          <MessageScrollerButton direction="end" />
        </MessageScroller>
      </MessageScrollerProvider>
      <div className="mx-auto w-full max-w-3xl shrink-0 px-4 py-4 sm:px-6">
        <div className="flex items-end gap-2 rounded-[2rem] border border-border bg-muted/40 p-2 focus-within:ring-1 focus-within:ring-ring/50">
          <Textarea
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                void submit();
              }
            }}
            placeholder={
              readyCount > 0
                ? "Ask a question about your sources..."
                : "Add a Ready source to start chatting"
            }
            disabled={
              readyCount === 0 ||
              status === "streaming" ||
              status === "submitted"
            }
            className="max-h-32 min-h-12 w-full resize-none border-0 bg-transparent px-4 py-3.5 shadow-none focus-visible:ring-0"
          />
          <div className="flex shrink-0 items-center pb-1.5 pr-1.5">
            {status === "streaming" || status === "submitted" ? (
              <Button
                size="icon"
                variant="secondary"
                className="rounded-full"
                aria-label="Stop response"
                onClick={stop}
              >
                <Square className="size-4" fill="currentColor" />
              </Button>
            ) : (
              <Button
                size="icon"
                className="rounded-full"
                aria-label="Send message"
                disabled={!input.trim() || readyCount === 0}
                onClick={() => void submit()}
              >
                <Send className="size-4" />
              </Button>
            )}
          </div>
        </div>
        <div className="mt-2 text-center text-xs text-muted-foreground">
          Chaibook can make mistakes. Check important info.
        </div>
        {error && (
          <p role="alert" className="mt-2 text-center text-sm text-destructive">
            {error.message}
          </p>
        )}
      </div>
    </div>
  );
}

function ArtifactViewer({ artifact, onClose }: { artifact: Artifact; onClose: () => void }) {
  const [cardIndex, setCardIndex] = useState(0);
  const [showBack, setShowBack] = useState(false);
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizSelected, setQuizSelected] = useState<number | null>(null);
  const [quizScore, setQuizScore] = useState(0);
  const [quizDone, setQuizDone] = useState(false);
  const content = artifact.content;
  const queryClient = useQueryClient();
  const deleteMutation = useMutation({
    mutationFn: () => apiFetch<void>(`/api/workspaces/${artifact.workspaceId}/artifacts/${artifact.id}`, { method: "DELETE" }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.artifacts(artifact.workspaceId) });
      onClose();
    },
  });

  const isContentObj = content && typeof content === "object" && !Array.isArray(content);

  const renderBody = () => {
    if (!isContentObj) return <p className="text-muted-foreground">No content available.</p>;

    if (artifact.type === "FLASHCARDS" && "cards" in content && Array.isArray(content.cards)) {
      const cards = content.cards as Array<{ front: string; back: string }>;
      const card = cards[cardIndex];
      return (
        <div className="flex flex-col items-center gap-6">
          <p className="text-sm text-muted-foreground">{cardIndex + 1} of {cards.length}</p>
          <button
            type="button"
            className="relative h-56 w-full max-w-lg cursor-pointer rounded-3xl border border-border bg-muted/40 p-8 text-left shadow-sm transition-all hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            onClick={() => setShowBack((v) => !v)}
            aria-label={showBack ? "Flip to question" : "Flip to answer"}
          >
            <span className="mb-3 block text-xs font-semibold uppercase tracking-wider text-primary">{showBack ? "Answer" : "Question"}</span>
            <span className="block text-lg leading-7">{showBack ? card?.back : card?.front}</span>
            <span className="absolute bottom-4 right-5 text-xs text-muted-foreground">Tap to flip</span>
          </button>
          <div className="flex items-center gap-3">
            <Button variant="outline" size="icon" disabled={cardIndex === 0} onClick={() => { setCardIndex((i) => i - 1); setShowBack(false); }}><ChevronLeft /></Button>
            <Button variant="ghost" size="sm" onClick={() => { setShowBack(false); setCardIndex(0); }}><RotateCcw className="mr-1 size-3.5" />Restart</Button>
            <Button variant="outline" size="icon" disabled={cardIndex === cards.length - 1} onClick={() => { setCardIndex((i) => i + 1); setShowBack(false); }}><ChevronRight /></Button>
          </div>
        </div>
      );
    }

    if (artifact.type === "QUIZ" && "questions" in content && Array.isArray(content.questions)) {
      const questions = content.questions as Array<{ question: string; options: string[]; correctIndex: number; explanation: string }>;
      if (quizDone) {
        return (
          <div className="flex flex-col items-center gap-6 py-8 text-center">
            <div className="flex size-20 items-center justify-center rounded-full bg-primary/10 text-primary">
              <span className="text-3xl font-bold">{quizScore}/{questions.length}</span>
            </div>
            <p className="text-lg font-semibold">Quiz complete!</p>
            <p className="text-sm text-muted-foreground">{quizScore === questions.length ? "Perfect score! 🎉" : `You got ${quizScore} out of ${questions.length} correct.`}</p>
            <Button onClick={() => { setQuizIndex(0); setQuizSelected(null); setQuizScore(0); setQuizDone(false); }}><RotateCcw className="mr-1 size-4" />Try again</Button>
          </div>
        );
      }
      const q = questions[quizIndex];
      return (
        <div className="flex flex-col gap-5">
          <p className="text-xs text-muted-foreground">Question {quizIndex + 1} of {questions.length}</p>
          <p className="text-base font-medium leading-7">{q?.question}</p>
          <div className="grid gap-2">
            {q?.options.map((option, i) => {
              const isCorrect = i === q.correctIndex;
              const isSelected = quizSelected === i;
              const revealed = quizSelected !== null;
              let variant: "outline" | "secondary" | "destructive" | "ghost" = "outline";
              if (revealed && isCorrect) variant = "secondary";
              else if (revealed && isSelected && !isCorrect) variant = "destructive";
              return (
                <button
                  key={i}
                  type="button"
                  disabled={revealed}
                  className={`w-full rounded-2xl border px-4 py-3 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    revealed && isCorrect ? "border-primary/40 bg-primary/10 text-primary font-medium" :
                    revealed && isSelected ? "border-destructive/40 bg-destructive/10 text-destructive" :
                    "border-border bg-background hover:bg-muted"
                  }`}
                  onClick={() => {
                    setQuizSelected(i);
                    if (i === q.correctIndex) setQuizScore((s) => s + 1);
                  }}
                >
                  <span className="mr-2 font-semibold text-muted-foreground">{String.fromCharCode(65 + i)}.</span>{option}
                </button>
              );
            })}
          </div>
          {quizSelected !== null && (
            <div className="rounded-2xl bg-muted/60 p-4 text-sm text-muted-foreground">
              <span className="font-medium text-foreground">Explanation: </span>{q?.explanation}
            </div>
          )}
          {quizSelected !== null && (
            <Button
              className="self-end"
              onClick={() => {
                if (quizIndex < questions.length - 1) { setQuizIndex((i) => i + 1); setQuizSelected(null); }
                else setQuizDone(true);
              }}
            >
              {quizIndex < questions.length - 1 ? <>Next <ChevronRight className="ml-1 size-4" /></> : "Finish quiz"}
            </Button>
          )}
        </div>
      );
    }

    if ((artifact.type === "SUMMARY" || artifact.type === "REPORT") && "markdown" in content) {
      return (
        <pre className="whitespace-pre-wrap font-sans text-sm leading-7 text-foreground">{String(content.markdown)}</pre>
      );
    }

    if (artifact.type === "TAKEAWAYS" && "items" in content && Array.isArray(content.items)) {
      return (
        <ul className="space-y-3">
          {(content.items as string[]).map((item, i) => (
            <li key={i} className="flex gap-3 text-sm leading-6">
              <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">{i + 1}</span>
              {item}
            </li>
          ))}
        </ul>
      );
    }

    if (artifact.type === "MINDMAP" && "nodes" in content && Array.isArray(content.nodes) && "edges" in content && Array.isArray(content.edges)) {
      type MindNode = { id: string; label: string };
      type MindEdge = { id: string; source: string; target: string };
      const nodes = content.nodes as MindNode[];
      const edges = content.edges as MindEdge[];
      const centerX = 400; const centerY = 300;
      const radius = 220;
      const nonRoot = nodes.slice(1);
      const positions: Record<string, { x: number; y: number }> = {};
      if (nodes[0]) positions[nodes[0].id] = { x: centerX, y: centerY };
      nonRoot.forEach((node, i) => {
        const angle = (i / nonRoot.length) * 2 * Math.PI - Math.PI / 2;
        positions[node.id] = { x: centerX + radius * Math.cos(angle), y: centerY + radius * Math.sin(angle) };
      });
      return (
        <div className="overflow-auto rounded-2xl border border-border bg-background p-6 shadow-sm">
          <div className="relative mx-auto aspect-video min-h-[400px] w-full max-w-4xl rounded-xl bg-muted/10">
            <svg viewBox="0 0 800 600" className="absolute inset-0 h-full w-full">
              <defs>
                <marker id="arrow" viewBox="0 0 10 10" refX="28" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 0 L 10 5 L 0 10 z" className="fill-muted-foreground/40" />
                </marker>
              </defs>
              {edges.map((edge) => {
                const s = positions[edge.source]; const t = positions[edge.target];
                if (!s || !t) return null;
                return (
                  <line
                    key={edge.id}
                    x1={s.x} y1={s.y} x2={t.x} y2={t.y}
                    className="stroke-muted-foreground/30 transition-all duration-300 hover:stroke-primary/50"
                    strokeWidth="2"
                    markerEnd="url(#arrow)"
                  />
                );
              })}
              {nodes.map((node, i) => {
                const pos = positions[node.id];
                if (!pos) return null;
                const isRoot = i === 0;
                const boxWidth = isRoot ? 140 : 120;
                const boxHeight = isRoot ? 50 : 40;
                return (
                  <g key={node.id} className="group cursor-pointer">
                    <rect
                      x={pos.x - boxWidth / 2}
                      y={pos.y - boxHeight / 2}
                      width={boxWidth}
                      height={boxHeight}
                      rx={boxHeight / 2}
                      className={isRoot
                        ? "fill-primary text-primary-foreground stroke-primary ring-4 ring-primary/20 shadow-md transition-all duration-300"
                        : "fill-background stroke-border shadow-sm transition-all duration-300 group-hover:stroke-primary/50 group-hover:shadow-md"
                      }
                      strokeWidth="1.5"
                    />
                    <text
                      x={pos.x}
                      y={pos.y + 4}
                      textAnchor="middle"
                      className={`select-none ${isRoot ? "fill-primary-foreground font-semibold" : "fill-foreground font-medium"} text-xs`}
                    >
                      {node.label.length > (isRoot ? 20 : 16) ? node.label.slice(0, isRoot ? 18 : 14) + "…" : node.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
          <p className="mt-4 text-center text-sm font-medium text-muted-foreground">{nodes.length} connected concepts mapped</p>
        </div>
      );
    }

    return <p className="text-sm text-muted-foreground">Preview not available for this artifact type.</p>;
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-start justify-between gap-3 border-b border-border px-6 py-5">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">{artifact.type.charAt(0) + artifact.type.slice(1).toLowerCase()}</p>
          <h2 className="mt-1 truncate font-heading text-xl font-semibold">{artifact.title}</h2>
        </div>
        <div className="flex shrink-0 gap-2">
          <Button variant="ghost" size="icon-sm" aria-label="Delete artifact" disabled={deleteMutation.isPending} onClick={() => { if (window.confirm("Delete this artifact?")) deleteMutation.mutate(); }}>
            <Trash2 className="size-4" />
          </Button>
          <Button variant="ghost" size="icon-sm" aria-label="Close viewer" onClick={onClose}><X className="size-4" /></Button>
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6">{renderBody()}</div>
    </div>
  );
}

function ToolsPanel({
  workspaceId,
  sources,
  selected,
}: {
  workspaceId: string;
  sources: Source[];
  selected: string[];
}) {
  const [openArtifact, setOpenArtifact] = useState<Artifact | null>(null);
  const queryClient = useQueryClient();
  const artifacts = useQuery({
    queryKey: queryKeys.artifacts(workspaceId),
    queryFn: () =>
      apiFetch<Artifact[]>(`/api/workspaces/${workspaceId}/artifacts`),
    refetchInterval: (query) =>
      query.state.data?.some(
        (artifact) =>
          artifact.status === "PENDING" || artifact.status === "PROCESSING",
      )
        ? 4000
        : false,
  });
  const generate = useMutation({
    mutationFn: (type: ArtifactType) =>
      apiFetch<Artifact>(`/api/workspaces/${workspaceId}/artifacts`, {
        method: "POST",
        body: JSON.stringify({
          type,
          ...(selected.length > 0 ? { sourceIds: selected } : {}),
        }),
      }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.artifacts(workspaceId) }),
  });
  const readyCount = sources.filter(
    (source) => source.status === "READY",
  ).length;
  return (
    <>
      {openArtifact && (
        <Sheet open onOpenChange={(open) => { if (!open) setOpenArtifact(null); }}>
          <SheetContent side="right" className="flex w-full max-w-2xl flex-col p-0 sm:max-w-2xl">
            <SheetHeader className="sr-only">
              <SheetTitle>{openArtifact.title}</SheetTitle>
              <SheetDescription>Full artifact viewer</SheetDescription>
            </SheetHeader>
            <ArtifactViewer artifact={openArtifact} onClose={() => setOpenArtifact(null)} />
          </SheetContent>
        </Sheet>
      )}
      <div className="flex h-full min-h-0 flex-col">
        <div className="border-b border-border px-4 py-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            Study tools
          </p>
          <h2 className="mt-1 font-heading text-lg font-semibold">
            Make something useful
          </h2>
          <p className="mt-2 text-xs text-muted-foreground">
            {selected.length > 0
              ? `Generating from ${selected.length} selected sources`
              : `Generating from all ${readyCount} ready sources`}
          </p>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-3">
          <div className="grid gap-2">
            {artifactTypes.map(({ type, label, description, icon: Icon }) => (
              <Card key={type} className="border-border shadow-none">
                <CardContent className="flex items-center gap-3 p-3">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Icon className="size-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">{label}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {description}
                    </p>
                  </div>
                  <Button
                    size="icon-sm"
                    aria-label={`Generate ${label}`}
                    disabled={readyCount === 0 || generate.isPending}
                    onClick={() => generate.mutate(type)}
                  >
                    <Plus />
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
          {readyCount === 0 && (
            <p className="mt-3 rounded-xl bg-muted p-3 text-xs text-muted-foreground">
              Add and process a source first.
            </p>
          )}
          {generate.error && (
            <p className="mt-3 text-xs text-destructive">
              {generate.error.message}
            </p>
          )}
          <div className="mt-6">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Recent artifacts
            </p>
            {artifacts.isPending ? (
              <div className="h-24 animate-pulse rounded-2xl bg-muted" />
            ) : artifacts.isError ? (
              <p className="text-sm text-destructive">
                {artifacts.error.message}
              </p>
            ) : artifacts.data.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Nothing generated yet.
              </p>
            ) : (
              <div className="grid gap-2">
                {artifacts.data.map((artifact) => (
                  <button
                    key={artifact.id}
                    type="button"
                    className={`w-full rounded-2xl border p-3 text-left transition-colors ${artifact.status === "READY" ? "border-border bg-background hover:bg-muted/60 cursor-pointer" : "border-border bg-background cursor-default"}`}
                    onClick={() => { if (artifact.status === "READY") setOpenArtifact(artifact); }}
                    disabled={artifact.status !== "READY"}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-medium">{artifact.title}</p>
                      <Badge
                        variant="outline"
                        className={
                          artifact.status === "READY"
                            ? "shrink-0 text-primary"
                            : artifact.status === "FAILED"
                              ? "shrink-0 text-destructive"
                              : "shrink-0 text-muted-foreground"
                        }
                      >
                        {artifact.status === "PENDING" || artifact.status === "PROCESSING" ? (
                          <LoaderCircle className="animate-spin" />
                        ) : null}
                        {artifact.status}
                      </Badge>
                    </div>
                    {artifact.status === "READY" && (
                      <p className="mt-1 text-xs text-muted-foreground">Click to open →</p>
                    )}
                    {artifact.status === "FAILED" && (
                      <p className="mt-2 text-xs text-destructive">
                        {typeof artifact.metadata?.processingError === "string"
                          ? artifact.metadata.processingError
                          : "Generation failed"}
                      </p>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

export default function WorkspaceBoardPage() {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const [selected, setSelected] = useState<string[]>([]);
  const [focusSource, setFocusSource] = useState<string | null>(null);
  const [sourcesOpen, setSourcesOpen] = useState(true);
  const workspace = useQuery({
    queryKey: queryKeys.workspace(workspaceId),
    queryFn: () => apiFetch<Workspace>(`/api/workspaces/${workspaceId}`),
  });
  const sources = useQuery({
    queryKey: queryKeys.sources(workspaceId, {}),
    queryFn: () => apiFetch<Source[]>(`/api/workspaces/${workspaceId}/sources`),
    refetchInterval: (query) =>
      query.state.data?.some(
        (source) =>
          source.status === "PENDING" || source.status === "PROCESSING",
      )
        ? 4000
        : false,
  });
  if (workspace.isPending || sources.isPending)
    return (
      <AppShell workspaceId={workspaceId}>
        <div className="grid h-[calc(100vh-4rem)] place-items-center p-6">
          <LoaderCircle className="size-7 animate-spin text-primary" />
        </div>
      </AppShell>
    );
  if (workspace.isError || sources.isError)
    return (
      <AppShell workspaceId={workspaceId}>
        <div className="p-8">
          <Card className="border-destructive/30">
            <CardHeader>
              <CardTitle>Workspace unavailable</CardTitle>
              <CardDescription>
                {workspace.error?.message || sources.error?.message}
              </CardDescription>
            </CardHeader>
          </Card>
        </div>
      </AppShell>
    );
  return (
    <AppShell workspaceId={workspaceId}>
      <div className={`relative flex h-[calc(100vh-4rem)] min-h-160 flex-col overflow-hidden lg:grid ${sourcesOpen ? "lg:grid-cols-[17.5rem_minmax(0,1fr)_20rem]" : "lg:grid-cols-[minmax(0,1fr)_20rem]"}`}>
        {!sourcesOpen && (
          <Button
            variant="outline"
            size="icon"
            className="absolute left-3 top-3 z-20 hidden lg:inline-flex"
            aria-label="Show sources panel"
            onClick={() => setSourcesOpen(true)}
          >
            <PanelLeftOpen />
          </Button>
        )}
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-border bg-background px-4 lg:hidden">
          <div className="flex items-center gap-2">
            <Sheet>
              <SheetTrigger
                render={
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label="Open sources"
                  />
                }
              >
                <Menu />
              </SheetTrigger>
              <SheetContent side="left" className="w-[min(88vw,22rem)] p-0">
                <SheetHeader className="border-b border-border p-5">
                  <SheetTitle>{workspace.data.title} sources</SheetTitle>
                  <SheetDescription>
                    Choose sources for your study tools.
                  </SheetDescription>
                </SheetHeader>
                <SourcePanel
                  workspaceId={workspaceId}
                  sources={sources.data}
                  selected={selected}
                  setSelected={setSelected}
                  focusSource={focusSource}
                />
              </SheetContent>
            </Sheet>
            <span className="font-heading font-semibold">
              {workspace.data.title}
            </span>
          </div>
          <div className="flex gap-2">
            <Sheet>
              <SheetTrigger
                render={
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label="Open study tools"
                  />
                }
              >
                <Sparkles />
              </SheetTrigger>
              <SheetContent side="right" className="w-[min(88vw,22rem)] p-0">
                <ToolsPanel
                  workspaceId={workspaceId}
                  sources={sources.data}
                  selected={selected}
                />
              </SheetContent>
            </Sheet>
          </div>
        </div>
        {sourcesOpen && <aside className="hidden min-h-0 border-r border-border bg-background lg:block">
          <SourcePanel
            workspaceId={workspaceId}
            sources={sources.data}
            selected={selected}
            setSelected={setSelected}
            focusSource={focusSource}
            onClose={() => setSourcesOpen(false)}
          />
        </aside>}
        <section className="min-h-0 flex-1">
          <ChatPanel
            workspaceId={workspaceId}
            sources={sources.data}
            selectedSource={focusSource}
            setSelectedSource={setFocusSource}
            sourcesOpen={sourcesOpen}
            setSourcesOpen={setSourcesOpen}
          />
        </section>
        <aside className="hidden min-h-0 border-l border-border bg-background lg:block">
          <ToolsPanel
            workspaceId={workspaceId}
            sources={sources.data}
            selected={selected}
          />
        </aside>
      </div>
    </AppShell>
  );
}
