"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { DefaultChatTransport, type UIMessage } from "ai";
import { useChat } from "@ai-sdk/react";
import {
  ArrowDown,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  FileCode2,
  FileText,
  Globe2,
  History,
  ListChecks,
  LoaderCircle,
  Network,
  NotebookText,
  PanelLeftClose,
  PanelLeftOpen,
  Play,
  RotateCcw,
  ScrollText,
  Send,
  Sparkles,
  Square,
  Trash2,
  Type,
  X,
} from "lucide-react";

import { AppShell } from "@/components/app-shell";
import { SourceDialog } from "@/components/source-dialog";
import {
  Button,
  EmptyState,
  ErrorNote,
  Hint,
  Markdown,
  MenuItem,
  MindMap,
  Modal,
  type MindMapEdge,
  type MindMapNode,
  PanelTitle,
  Popover,
  Skeleton,
  StatusTag,
  Textarea,
} from "@/components/kit";
import {
  apiFetch,
  API_URL,
  queryKeys,
  type Artifact,
  type Source,
  type SourceType,
  type Workspace,
} from "@/lib/api";
import { cn } from "@/lib/utils";

const sourceIcons: Record<SourceType, typeof FileText> = {
  PDF: FileText,
  WEBSITE: Globe2,
  YOUTUBE: Play,
  TEXT: Type,
  MARKDOWN: FileCode2,
};

const artifactTypes = [
  { type: "SUMMARY", label: "Summary", description: "A short overview", icon: NotebookText },
  { type: "TAKEAWAYS", label: "Takeaways", description: "Points worth remembering", icon: ListChecks },
  { type: "FLASHCARDS", label: "Flashcards", description: "Question front, answer back", icon: BookOpen },
  { type: "QUIZ", label: "Quiz", description: "Multiple choice with a score", icon: Sparkles },
  { type: "MINDMAP", label: "Mind map", description: "How the topics connect", icon: Network },
  { type: "REPORT", label: "Report", description: "A longer write-up in sections", icon: ScrollText },
] as const;

type ArtifactType = (typeof artifactTypes)[number]["type"];
const artifactLabel = Object.fromEntries(
  artifactTypes.map((item) => [item.type, item.label]),
) as Record<ArtifactType, string>;

type Citation = {
  sourceId: string;
  sourceTitle: string;
  sourceType: string;
  chunkIndex?: number;
  page?: number;
  excerpt: string;
  score?: number;
  url?: string;
};

type MessageWithCitations = UIMessage & { citations?: Citation[] };
type StoredMessage = {
  id: string;
  role: "USER" | "ASSISTANT";
  content: string;
  citations: unknown;
};

function toUiMessages(history: StoredMessage[]): MessageWithCitations[] {
  return history.map(
    (message) =>
      ({
        id: message.id,
        role: message.role === "USER" ? "user" : "assistant",
        parts: [{ type: "text", text: message.content }],
        citations: Array.isArray(message.citations)
          ? (message.citations as Citation[])
          : undefined,
      }) as MessageWithCitations,
  );
}

function citationPlace(citation: Citation) {
  if (citation.sourceType === "WEB") return "Web";
  if (citation.page) return `Page ${citation.page}`;
  return null;
}

/* ------------------------------------------------------------------ */
/* Sources                                                              */
/* ------------------------------------------------------------------ */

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
  const readyCount = sources.filter((source) => source.status === "READY").length;
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3.5">
        <PanelTitle
          title="Sources"
          note={
            selected.length > 0
              ? `${selected.length} ticked for study tools`
              : `${readyCount} of ${sources.length} ready`
          }
        />
        {onClose && (
          <Button variant="ghost" size="icon-sm" aria-label="Hide sources" onClick={onClose}>
            <PanelLeftClose />
          </Button>
        )}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        {sources.length === 0 ? (
          <EmptyState className="min-h-64 px-4" icon={<FileText />} title="No sources yet">
            Add a PDF, link or notes. Answers can only cite what&rsquo;s here.
          </EmptyState>
        ) : (
          <ul className="grid gap-1">
            {sources.map((source) => {
              const Icon = sourceIcons[source.type];
              const isSelected = selected.includes(source.id);
              const checkboxId = `use-${source.id}`;
              return (
                <li
                  key={source.id}
                  className={cn(
                    "group flex items-start gap-2.5 rounded-lg border px-2.5 py-2.5 transition-colors",
                    isSelected ? "border-ink/30 bg-ink-soft/60" : "border-transparent hover:bg-wash",
                    focusSource === source.id && "border-highlight bg-highlight/25",
                  )}
                >
                  <input
                    id={checkboxId}
                    type="checkbox"
                    checked={isSelected}
                    disabled={source.status !== "READY"}
                    onChange={() =>
                      setSelected(
                        isSelected
                          ? selected.filter((id) => id !== source.id)
                          : [...selected, source.id],
                      )
                    }
                    className="mt-1 size-4 shrink-0 accent-[var(--ink)] disabled:opacity-40"
                    aria-label={`Use ${source.title} for study tools`}
                  />
                  <label htmlFor={checkboxId} className="min-w-0 flex-1 cursor-pointer">
                    <span className="flex items-start gap-1.5">
                      <Icon className="mt-0.5 size-3.5 shrink-0 text-ink" aria-hidden="true" />
                      <span className="line-clamp-2 text-sm font-medium leading-5">
                        {source.title}
                      </span>
                    </span>
                    <StatusTag status={source.status} className="ml-5 mt-1.5" />
                  </label>
                  <Link
                    href={`/workspaces/${workspaceId}/sources/${source.id}`}
                    aria-label={`Open ${source.title}`}
                    className="grid size-7 shrink-0 place-items-center rounded-md text-pencil opacity-60 hover:bg-sheet hover:text-ink group-hover:opacity-100"
                  >
                    <ChevronRight className="size-4" />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      <div className="border-t border-line p-3">
        <SourceDialog workspaceId={workspaceId} variant="outline" className="w-full" />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Chat                                                                 */
/* ------------------------------------------------------------------ */

function AnswerText({
  message,
  onCite,
}: {
  message: MessageWithCitations;
  onCite: (sourceId: string) => void;
}) {
  const text = message.parts
    .filter((part) => part.type === "text")
    .map((part) => part.text)
    .join("");
  const used = Array.from(
    new Set(
      [...text.matchAll(/\[(\d+)\]/g)]
        .map((match) => Number(match[1]))
        .filter((n) => message.citations?.[n - 1]),
    ),
  ).sort((a, b) => a - b);

  const renderCitation = (n: number) => {
    const citation = message.citations?.[n - 1];
    if (!citation) return null;
    const place = citationPlace(citation);
    return (
      <Hint
        trigger={
          <button
            type="button"
            onClick={() => citation.sourceType !== "WEB" && onCite(citation.sourceId)}
            className="mx-px rounded-sm px-0.5 align-super font-heading text-[0.7em] font-bold leading-none text-ink hover:bg-highlight/60"
            aria-label={`Source ${n}: ${citation.sourceTitle}`}
          >
            {n}
          </button>
        }
      >
        <span className="block font-medium">{citation.sourceTitle}</span>
        {place && <span className="mt-0.5 block text-xs text-ink">{place}</span>}
        <span className="mt-1.5 block text-xs leading-5 text-pencil">
          &ldquo;{citation.excerpt.trim()}&hellip;&rdquo;
        </span>
      </Hint>
    );
  };

  return (
    <div>
      <Markdown renderCitation={renderCitation}>{text}</Markdown>
      {used.length > 0 && (
        <ol className="mt-3 border-t border-graphite/20 pt-2 text-xs leading-6 text-pencil">
          {used.map((n) => {
            const citation = message.citations![n - 1];
            const place = citationPlace(citation);
            return (
              <li key={n} className="flex gap-2">
                <span className="w-3 shrink-0 font-bold text-ink">{n}</span>
                {citation.url ? (
                  <a href={citation.url} target="_blank" rel="noreferrer" className="truncate hover:text-ink hover:underline">
                    {citation.sourceTitle}
                  </a>
                ) : (
                  <button type="button" onClick={() => onCite(citation.sourceId)} className="truncate text-left hover:text-ink hover:underline">
                    {citation.sourceTitle}
                  </button>
                )}
                {place && <span className="shrink-0">{place}</span>}
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

function ChatPanel({
  workspaceId,
  workspaceTitle,
  sources,
  setSelectedSource,
  sourcesOpen,
  setSourcesOpen,
}: {
  workspaceId: string;
  workspaceTitle: string;
  sources: Source[];
  setSelectedSource: (id: string | null) => void;
  sourcesOpen: boolean;
  setSourcesOpen: (open: boolean) => void;
}) {
  const [conversationId, setConversationId] = useState<string | undefined>();
  const [webSearch, setWebSearch] = useState(false);
  const [input, setInput] = useState("");
  const [historyLoading, setHistoryLoading] = useState(false);
  const [atBottom, setAtBottom] = useState(true);
  const hydratedHistory = useRef(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();
  const readyCount = sources.filter((source) => source.status === "READY").length;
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
  const busy = status === "streaming" || status === "submitted";

  const openConversation = useCallback(
    async (id: string) => {
      const history = await apiFetch<StoredMessage[]>(
        `/api/workspaces/${workspaceId}/conversations/${id}/messages`,
      );
      setConversationId(id);
      setMessages(toUiMessages(history));
    },
    [setMessages, workspaceId],
  );

  useEffect(() => {
    if (hydratedHistory.current || conversations.isPending || !conversations.data?.length) return;
    hydratedHistory.current = true;
    const latest = [...conversations.data].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
    setHistoryLoading(true);
    void openConversation(latest.id)
      .catch(() => undefined)
      .finally(() => setHistoryLoading(false));
  }, [conversations.data, conversations.isPending, openConversation]);

  // Follow new text while the reader is at the bottom; leave them alone if they scrolled up.
  useEffect(() => {
    const node = scrollRef.current;
    if (node && atBottom) node.scrollTop = node.scrollHeight;
  }, [messages, atBottom]);

  const submit = async () => {
    const text = input.trim();
    if (!text || readyCount === 0 || busy) return;
    setInput("");
    setAtBottom(true);
    await sendMessage({ text });
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-paper">
      <div className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-line px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-2">
          {!sourcesOpen && (
            <Button
              variant="ghost"
              size="icon-sm"
              className="hidden lg:inline-flex"
              aria-label="Show sources"
              onClick={() => setSourcesOpen(true)}
            >
              <PanelLeftOpen />
            </Button>
          )}
          <h1 className="truncate font-heading text-base font-semibold">{workspaceTitle}</h1>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <Popover
            label="Chat history"
            trigger={(props) => (
              <Button variant="ghost" size="sm" {...props}>
                <History /> <span className="hidden sm:inline">History</span>
              </Button>
            )}
          >
            {(close) => (
              <div className="grid gap-1">
                <MenuItem
                  role="button"
                  className="font-medium text-ink"
                  onClick={() => {
                    setConversationId(undefined);
                    setMessages([]);
                    close();
                  }}
                >
                  Start a new chat
                </MenuItem>
                <div className="my-1 border-t border-line" />
                {conversations.isPending ? (
                  <p className="px-3 py-2 text-xs text-pencil">Loading chats&hellip;</p>
                ) : conversations.isError ? (
                  <p className="px-3 py-2 text-xs text-danger">{conversations.error.message}</p>
                ) : conversations.data.length === 0 ? (
                  <p className="px-3 py-2 text-xs text-pencil">No earlier chats in this workspace.</p>
                ) : (
                  <div className="grid max-h-64 gap-0.5 overflow-y-auto">
                    {conversations.data.map((conversation) => (
                      <MenuItem
                        key={conversation.id}
                        role="button"
                        className={cn(
                          "h-auto py-2 leading-5",
                          conversation.id === conversationId && "bg-ink-soft text-ink",
                        )}
                        onClick={() => {
                          close();
                          void openConversation(conversation.id);
                        }}
                      >
                        <span className="line-clamp-2">{conversation.title || "Untitled chat"}</span>
                      </MenuItem>
                    ))}
                  </div>
                )}
              </div>
            )}
          </Popover>
        </div>
      </div>

      <div className="relative min-h-0 flex-1">
        <div
          ref={scrollRef}
          onScroll={(event) => {
            const node = event.currentTarget;
            setAtBottom(node.scrollHeight - node.scrollTop - node.clientHeight < 48);
          }}
          className="h-full overflow-y-auto"
        >
          <div className="margin-rule mx-auto min-h-full w-full max-w-3xl [--margin-x:3.25rem] sm:[--margin-x:4.5rem]">
            {historyLoading ? (
              <div className="flex min-h-88 items-center justify-center gap-2 text-sm text-pencil">
                <LoaderCircle className="size-4 animate-spin" /> Opening your last chat&hellip;
              </div>
            ) : messages.length === 0 ? (
              <div className="flex min-h-[60vh] flex-col justify-center py-12 pl-[4.5rem] pr-6 sm:pl-[6rem]">
                <p className="ink-hand text-2xl leading-9">
                  {readyCount > 0 ? "Ask anything from your sources." : "Add a source to start."}
                </p>
                <p className="mt-2 max-w-md text-sm leading-6 text-pencil">
                  {readyCount > 0
                    ? `Answers come from the ${readyCount} ready source${readyCount === 1 ? "" : "s"} on the left, with numbered citations you can hover to check.`
                    : "Once a source shows Ready, you can ask questions about it here."}
                </p>
              </div>
            ) : (
              <ol className="grid gap-8 py-8 pr-5 sm:pr-8">
                {messages.map((message) => {
                  const isUser = message.role === "user";
                  return (
                    <li key={message.id} className="grid grid-cols-[3.25rem_1fr] sm:grid-cols-[4.5rem_1fr]">
                      <span className="ink-hand pr-3 text-right text-lg leading-8 text-margin sm:pr-4">
                        {isUser ? "Q." : "Ans."}
                      </span>
                      <div className="min-w-0 pl-4 sm:pl-5">
                        {isUser ? (
                          <p className="ink-hand whitespace-pre-wrap text-[1.2rem] leading-8">
                            {message.parts
                              .filter((part) => part.type === "text")
                              .map((part) => part.text)
                              .join("")}
                          </p>
                        ) : (
                          <AnswerText
                            message={message as MessageWithCitations}
                            onCite={setSelectedSource}
                          />
                        )}
                      </div>
                    </li>
                  );
                })}
                {status === "submitted" && (
                  <li className="grid grid-cols-[3.25rem_1fr] sm:grid-cols-[4.5rem_1fr]">
                    <span className="ink-hand pr-3 text-right text-lg leading-8 text-margin sm:pr-4">Ans.</span>
                    <span className="flex items-center gap-2 pl-4 text-sm text-pencil sm:pl-5">
                      <LoaderCircle className="size-4 animate-spin" />
                      {webSearch ? "Checking your sources and the web…" : "Checking your sources…"}
                    </span>
                  </li>
                )}
              </ol>
            )}
          </div>
        </div>
        {!atBottom && (
          <Button
            variant="outline"
            size="sm"
            className="absolute bottom-3 left-1/2 -translate-x-1/2 shadow-md"
            onClick={() => {
              const node = scrollRef.current;
              if (node) node.scrollTo({ top: node.scrollHeight, behavior: "smooth" });
            }}
          >
            <ArrowDown /> Latest
          </Button>
        )}
      </div>

      <div className="shrink-0 border-t border-line bg-paper px-4 pb-3 pt-3 sm:px-6">
        <form
          className="mx-auto max-w-3xl rounded-xl border border-line bg-sheet focus-within:border-ink focus-within:ring-3 focus-within:ring-ink/15"
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
        >
          <label htmlFor="chat-input" className="sr-only">
            Your question
          </label>
          <Textarea
            id="chat-input"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                void submit();
              }
            }}
            placeholder={readyCount > 0 ? "Ask a question about your sources" : "Add a source that shows Ready first"}
            disabled={readyCount === 0 || busy}
            rows={1}
            className="max-h-36 min-h-12 resize-none border-0 bg-transparent px-4 py-3 focus:ring-0"
          />
          <div className="flex items-center justify-between gap-2 px-2 pb-2">
            <button
              type="button"
              aria-pressed={webSearch}
              onClick={() => setWebSearch(!webSearch)}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[13px] font-medium transition-colors",
                webSearch ? "bg-ink-soft text-ink" : "text-pencil hover:bg-wash hover:text-graphite",
              )}
            >
              <Globe2 className="size-4" />
              Web search {webSearch ? "on" : "off"}
            </button>
            {busy ? (
              <Button size="icon-sm" variant="quiet" aria-label="Stop the answer" onClick={stop}>
                <Square className="size-3.5" fill="currentColor" />
              </Button>
            ) : (
              <Button
                type="submit"
                size="icon-sm"
                aria-label="Send question"
                disabled={!input.trim() || readyCount === 0}
              >
                <Send />
              </Button>
            )}
          </div>
        </form>
        <p className="mx-auto mt-2 max-w-3xl text-center text-xs text-pencil">
          Answers can be wrong. Hover a citation to check it against the source.
        </p>
        {error && (
          <p role="alert" className="mx-auto mt-2 max-w-3xl text-center text-sm text-danger">
            {error.message}
          </p>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Study material viewer                                                */
/* ------------------------------------------------------------------ */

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
    mutationFn: () =>
      apiFetch<void>(`/api/workspaces/${artifact.workspaceId}/artifacts/${artifact.id}`, { method: "DELETE" }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.artifacts(artifact.workspaceId) });
      onClose();
    },
  });

  const isContentObj = content && typeof content === "object" && !Array.isArray(content);

  const renderBody = () => {
    if (!isContentObj) return <p className="text-pencil">This item has no content.</p>;

    if (artifact.type === "FLASHCARDS" && "cards" in content && Array.isArray(content.cards)) {
      const cards = content.cards as Array<{ front: string; back: string }>;
      const card = cards[cardIndex];
      return (
        <div className="flex flex-col items-center gap-6">
          <p className="text-sm text-pencil">
            Card {cardIndex + 1} of {cards.length}
          </p>
          <button
            type="button"
            onClick={() => setShowBack((v) => !v)}
            aria-label={showBack ? "Show the question" : "Show the answer"}
            className={cn(
              "relative min-h-60 w-full max-w-lg rounded-lg border p-8 text-left shadow-[0_18px_40px_-28px_rgb(15_21_41/0.6)] transition-colors",
              showBack ? "border-ink/30 bg-ink-soft" : "ruled border-line bg-sheet [--ruling:2rem]",
            )}
          >
            <span className={cn("mb-3 block text-sm font-medium", showBack ? "text-ink" : "text-pencil")}>
              {showBack ? "Answer" : "Question"}
            </span>
            <span className={cn("block leading-8", showBack ? "text-lg" : "ink-hand text-2xl")}>
              {showBack ? card?.back : card?.front}
            </span>
            <span className="absolute bottom-4 right-5 text-xs text-pencil">
              {showBack ? "Tap for the question" : "Tap for the answer"}
            </span>
          </button>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              aria-label="Previous card"
              disabled={cardIndex === 0}
              onClick={() => {
                setCardIndex((i) => i - 1);
                setShowBack(false);
              }}
            >
              <ChevronLeft />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setShowBack(false);
                setCardIndex(0);
              }}
            >
              <RotateCcw /> Start over
            </Button>
            <Button
              variant="outline"
              size="icon"
              aria-label="Next card"
              disabled={cardIndex === cards.length - 1}
              onClick={() => {
                setCardIndex((i) => i + 1);
                setShowBack(false);
              }}
            >
              <ChevronRight />
            </Button>
          </div>
        </div>
      );
    }

    if (artifact.type === "QUIZ" && "questions" in content && Array.isArray(content.questions)) {
      const questions = content.questions as Array<{
        question: string;
        options: string[];
        correctIndex: number;
        explanation: string;
      }>;
      if (quizDone) {
        return (
          <div className="flex flex-col items-center gap-4 py-10 text-center">
            <p className="ink-hand -rotate-3 text-6xl leading-none text-margin">
              {quizScore}/{questions.length}
            </p>
            <p className="font-heading text-xl font-semibold">
              {quizScore === questions.length ? "Full marks." : "Quiz finished."}
            </p>
            <p className="text-sm text-pencil">
              You got {quizScore} of {questions.length} right.
              {quizScore < questions.length && " Go again to lock in the ones you missed."}
            </p>
            <Button
              className="mt-2"
              onClick={() => {
                setQuizIndex(0);
                setQuizSelected(null);
                setQuizScore(0);
                setQuizDone(false);
              }}
            >
              <RotateCcw /> Take it again
            </Button>
          </div>
        );
      }
      const q = questions[quizIndex];
      return (
        <div className="flex flex-col gap-5">
          <div className="flex items-center gap-3 text-sm text-pencil">
            <span>
              Question {quizIndex + 1} of {questions.length}
            </span>
            <span className="h-1 flex-1 overflow-hidden rounded-full bg-wash">
              <span
                className="block h-full rounded-full bg-ink transition-[width]"
                style={{ width: `${(quizIndex / questions.length) * 100}%` }}
              />
            </span>
          </div>
          <p className="text-lg font-medium leading-8">{q?.question}</p>
          <div className="grid gap-2">
            {q?.options.map((option, i) => {
              const isCorrect = i === q.correctIndex;
              const isSelected = quizSelected === i;
              const revealed = quizSelected !== null;
              return (
                <button
                  key={i}
                  type="button"
                  disabled={revealed}
                  onClick={() => {
                    setQuizSelected(i);
                    if (i === q.correctIndex) setQuizScore((s) => s + 1);
                  }}
                  className={cn(
                    "flex w-full items-start gap-3 rounded-lg border px-4 py-3 text-left text-[0.95rem] leading-6 transition-colors",
                    revealed && isCorrect
                      ? "border-done/40 bg-done-soft text-graphite"
                      : revealed && isSelected
                        ? "border-danger/40 bg-danger-soft text-graphite"
                        : revealed
                          ? "border-line text-pencil"
                          : "border-line bg-sheet hover:border-ink/40",
                  )}
                >
                  <span className="font-heading font-semibold text-pencil">{String.fromCharCode(65 + i)}.</span>
                  <span className="flex-1">{option}</span>
                  {revealed && isCorrect && <span className="ink-hand text-lg leading-6 text-done">&#10003;</span>}
                  {revealed && isSelected && !isCorrect && <span className="ink-hand text-lg leading-6 text-danger">&#10007;</span>}
                </button>
              );
            })}
          </div>
          {quizSelected !== null && (
            <div className="rounded-lg border-l-2 border-ink bg-wash p-4 text-sm leading-6 text-pencil">
              <span className="font-medium text-graphite">Why: </span>
              {q?.explanation}
            </div>
          )}
          {quizSelected !== null && (
            <Button
              className="self-end"
              onClick={() => {
                if (quizIndex < questions.length - 1) {
                  setQuizIndex((i) => i + 1);
                  setQuizSelected(null);
                } else setQuizDone(true);
              }}
            >
              {quizIndex < questions.length - 1 ? (
                <>
                  Next question <ChevronRight />
                </>
              ) : (
                "See my score"
              )}
            </Button>
          )}
        </div>
      );
    }

    if ((artifact.type === "SUMMARY" || artifact.type === "REPORT") && "markdown" in content) {
      return <Markdown className="max-w-[68ch]">{String(content.markdown)}</Markdown>;
    }

    if (artifact.type === "TAKEAWAYS" && "items" in content && Array.isArray(content.items)) {
      return (
        <ol className="grid gap-0">
          {(content.items as string[]).map((item, i) => (
            <li key={i} className="grid grid-cols-[2.5rem_1fr] border-b border-rule py-3 leading-7">
              <span className="ink-hand text-lg leading-7 text-ink">{i + 1}.</span>
              <span>{item}</span>
            </li>
          ))}
        </ol>
      );
    }

    if (
      artifact.type === "MINDMAP" &&
      "nodes" in content &&
      Array.isArray(content.nodes) &&
      "edges" in content &&
      Array.isArray(content.edges)
    ) {
      return (
        <MindMap
          nodes={content.nodes as MindMapNode[]}
          edges={content.edges as MindMapEdge[]}
        />
      );
    }

    return <p className="text-sm text-pencil">There&rsquo;s no preview for this kind of item yet.</p>;
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-start justify-between gap-3 border-b border-line px-6 py-5">
        <div className="min-w-0">
          <p className="text-sm text-ink">{artifactLabel[artifact.type as ArtifactType] ?? artifact.type}</p>
          <h2 className="mt-0.5 font-heading text-xl font-bold leading-7 tracking-[-0.01em]">{artifact.title}</h2>
        </div>
        <div className="flex shrink-0 gap-1">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Delete this item"
            disabled={deleteMutation.isPending}
            onClick={() => {
              if (window.confirm("Delete this study material?")) deleteMutation.mutate();
            }}
          >
            <Trash2 />
          </Button>
          <Button variant="ghost" size="icon-sm" aria-label="Close" onClick={onClose}>
            <X />
          </Button>
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6">{renderBody()}</div>
      {deleteMutation.error && (
        <p role="alert" className="border-t border-line px-6 py-3 text-sm text-danger">
          {deleteMutation.error.message}
        </p>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Study tools                                                          */
/* ------------------------------------------------------------------ */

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
    queryFn: () => apiFetch<Artifact[]>(`/api/workspaces/${workspaceId}/artifacts`),
    refetchInterval: (query) =>
      query.state.data?.some((artifact) => artifact.status === "PENDING" || artifact.status === "PROCESSING")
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
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.artifacts(workspaceId) }),
  });
  const readyCount = sources.filter((source) => source.status === "READY").length;
  return (
    <>
      <Modal
        open={Boolean(openArtifact)}
        onClose={() => setOpenArtifact(null)}
        title={openArtifact?.title ?? "Study material"}
        side="right"
        hideHeader
      >
        {openArtifact && <ArtifactViewer artifact={openArtifact} onClose={() => setOpenArtifact(null)} />}
      </Modal>
      <div className="flex h-full min-h-0 flex-col">
        <div className="border-b border-line px-4 py-3.5">
          <PanelTitle
            title="Study tools"
            note={
              readyCount === 0
                ? "Needs at least one ready source"
                : selected.length > 0
                  ? `From the ${selected.length} ticked source${selected.length === 1 ? "" : "s"}`
                  : `From all ${readyCount} ready source${readyCount === 1 ? "" : "s"}`
            }
          />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          <ul className="grid gap-px p-2">
            {artifactTypes.map(({ type, label, description, icon: Icon }) => {
              const pending = generate.isPending && generate.variables === type;
              return (
                <li key={type}>
                  <button
                    type="button"
                    disabled={readyCount === 0 || generate.isPending}
                    onClick={() => generate.mutate(type)}
                    className="group flex w-full items-center gap-3 rounded-lg px-2.5 py-2.5 text-left transition-colors hover:bg-wash disabled:opacity-50"
                  >
                    <span className="grid size-8 shrink-0 place-items-center rounded-md border border-line bg-sheet text-ink">
                      {pending ? <LoaderCircle className="size-4 animate-spin" /> : <Icon className="size-4" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium">Make {label.toLowerCase()}</span>
                      <span className="block truncate text-xs text-pencil">{description}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          {generate.error && <p className="px-4 pb-2 text-xs text-danger">{generate.error.message}</p>}

          <div className="border-t border-line px-4 pb-4 pt-4">
            <h3 className="text-sm font-semibold">Made so far</h3>
            <div className="mt-3">
              {artifacts.isPending ? (
                <Skeleton className="h-20" />
              ) : artifacts.isError ? (
                <p className="text-sm text-danger">{artifacts.error.message}</p>
              ) : artifacts.data.length === 0 ? (
                <p className="text-sm leading-6 text-pencil">
                  Nothing yet. Pick a tool above; it takes about a minute.
                </p>
              ) : (
                <ul className="grid gap-1.5">
                  {artifacts.data.map((artifact) => {
                    const ready = artifact.status === "READY";
                    return (
                      <li key={artifact.id}>
                        <button
                          type="button"
                          disabled={!ready}
                          onClick={() => ready && setOpenArtifact(artifact)}
                          className={cn(
                            "w-full rounded-lg border border-line bg-sheet px-3 py-2.5 text-left transition-colors",
                            ready ? "hover:border-ink/40" : "cursor-default",
                          )}
                        >
                          <span className="flex items-center justify-between gap-2">
                            <span className="text-xs text-pencil">
                              {artifactLabel[artifact.type as ArtifactType] ?? artifact.type}
                            </span>
                            {!ready && <StatusTag status={artifact.status} />}
                          </span>
                          <span className="mt-0.5 block truncate text-sm font-medium">{artifact.title}</span>
                          {artifact.status === "FAILED" && (
                            <span className="mt-1 block text-xs text-danger">
                              {typeof artifact.metadata?.processingError === "string"
                                ? artifact.metadata.processingError
                                : "This one didn't generate. Try making it again."}
                            </span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                 */
/* ------------------------------------------------------------------ */

export default function WorkspaceBoardPage() {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const [selected, setSelected] = useState<string[]>([]);
  const [focusSource, setFocusSource] = useState<string | null>(null);
  const [sourcesOpen, setSourcesOpen] = useState(true);
  const [mobilePanel, setMobilePanel] = useState<"sources" | "tools" | null>(null);
  const workspace = useQuery({
    queryKey: queryKeys.workspace(workspaceId),
    queryFn: () => apiFetch<Workspace>(`/api/workspaces/${workspaceId}`),
  });
  const sources = useQuery({
    queryKey: queryKeys.sources(workspaceId, {}),
    queryFn: () => apiFetch<Source[]>(`/api/workspaces/${workspaceId}/sources`),
    refetchInterval: (query) =>
      query.state.data?.some((source) => source.status === "PENDING" || source.status === "PROCESSING")
        ? 4000
        : false,
  });

  const focusCited = (id: string | null) => {
    setFocusSource(id);
    setSourcesOpen(true);
  };

  if (workspace.isPending || sources.isPending)
    return (
      <AppShell workspaceId={workspaceId}>
        <div className="grid h-[calc(100vh-4rem)] place-items-center p-6">
          <LoaderCircle className="size-7 animate-spin text-ink" />
        </div>
      </AppShell>
    );
  if (workspace.isError || sources.isError)
    return (
      <AppShell workspaceId={workspaceId}>
        <div className="mx-auto max-w-2xl p-8">
          <ErrorNote
            title="This workspace couldn't be opened."
            message={workspace.error?.message || sources.error?.message}
            action={
              <Button href="/workspaces" variant="outline">
                Back to workspaces
              </Button>
            }
          />
        </div>
      </AppShell>
    );

  return (
    <AppShell workspaceId={workspaceId}>
      <Modal
        open={mobilePanel === "sources"}
        onClose={() => setMobilePanel(null)}
        title="Sources"
        side="left"
        hideHeader
      >
        <SourcePanel
          workspaceId={workspaceId}
          sources={sources.data}
          selected={selected}
          setSelected={setSelected}
          focusSource={focusSource}
          onClose={() => setMobilePanel(null)}
        />
      </Modal>
      <Modal
        open={mobilePanel === "tools"}
        onClose={() => setMobilePanel(null)}
        title="Study tools"
        side="right"
        hideHeader
        className="w-[min(88vw,22rem)]"
      >
        <ToolsPanel workspaceId={workspaceId} sources={sources.data} selected={selected} />
      </Modal>

      <div
        className={cn(
          "flex h-[calc(100dvh-4rem)] min-h-[36rem] flex-col overflow-hidden lg:grid",
          sourcesOpen ? "lg:grid-cols-[18rem_minmax(0,1fr)_19rem]" : "lg:grid-cols-[minmax(0,1fr)_19rem]",
        )}
      >
        <div className="flex h-12 shrink-0 items-center justify-between gap-2 border-b border-line bg-paper px-3 lg:hidden">
          <Button variant="ghost" size="sm" onClick={() => setMobilePanel("sources")}>
            <FileText /> Sources ({sources.data.length})
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setMobilePanel("tools")}>
            <Sparkles /> Study tools
          </Button>
        </div>
        {sourcesOpen && (
          <aside aria-label="Sources" className="hidden min-h-0 border-r border-line bg-sheet lg:block">
            <SourcePanel
              workspaceId={workspaceId}
              sources={sources.data}
              selected={selected}
              setSelected={setSelected}
              focusSource={focusSource}
              onClose={() => setSourcesOpen(false)}
            />
          </aside>
        )}
        <section aria-label="Chat" className="min-h-0 flex-1">
          <ChatPanel
            workspaceId={workspaceId}
            workspaceTitle={workspace.data.title}
            sources={sources.data}
            setSelectedSource={focusCited}
            sourcesOpen={sourcesOpen}
            setSourcesOpen={setSourcesOpen}
          />
        </section>
        <aside aria-label="Study tools" className="hidden min-h-0 border-l border-line bg-sheet lg:block">
          <ToolsPanel workspaceId={workspaceId} sources={sources.data} selected={selected} />
        </aside>
      </div>
    </AppShell>
  );
}
