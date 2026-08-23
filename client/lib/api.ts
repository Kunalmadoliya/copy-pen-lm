export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8081";

export type ChatModel = "gpt-4o-mini" | "gpt-4o";
export type SourceType = "PDF" | "WEBSITE" | "YOUTUBE" | "TEXT" | "MARKDOWN";
export type SourceStatus = "PENDING" | "PROCESSING" | "READY" | "FAILED";

export type Workspace = {
  id: string;
  title: string;
  description: string | null;
  icon: string | null;
  defaultModel: ChatModel | string;
  createdAt: string;
  updatedAt: string;
};

export type Source = {
  id: string;
  workspaceId: string;
  type: SourceType;
  title: string;
  content: string | null;
  url: string | null;
  status: SourceStatus;
  metadata: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
};

export type Memory = {
  id: string;
  memory: string;
  createdAt: string;
  updatedAt: string;
  metadata: Record<string, unknown> | null;
  categories: string[];
  source: "manual" | "learned";
};

export type Artifact = {
  id: string;
  workspaceId: string;
  type: "SUMMARY" | "TAKEAWAYS" | "FLASHCARDS" | "QUIZ" | "MINDMAP" | "REPORT";
  title: string;
  content: Record<string, unknown> | null;
  sourceIds: string[];
  status: "PENDING" | "PROCESSING" | "READY" | "FAILED";
  metadata: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
};

export type ApiErrorShape = {
  error: string;
  details?: Record<string, string[]>;
};

export class ApiError extends Error {
  status: number;
  details?: Record<string, string[]>;

  constructor(status: number, payload: ApiErrorShape) {
    super(payload.error);
    this.name = "ApiError";
    this.status = status;
    this.details = payload.details;
  }
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const bodyIsFormData = init.body instanceof FormData;
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    credentials: "include",
    headers: {
      ...(bodyIsFormData ? {} : { "Content-Type": "application/json" }),
      ...init.headers,
    },
  });

  if (response.status === 204) return undefined as T;

  const payload = (await response.json()) as T | ApiErrorShape;
  if (!response.ok) {
    const errorPayload = payload as ApiErrorShape;
    throw new ApiError(response.status, errorPayload);
  }
  return payload as T;
}

export const queryKeys = {
  workspaces: ["workspaces"] as const,
  workspace: (id: string) => ["workspaces", id] as const,
  sources: (workspaceId: string, filters: Record<string, string>) => ["workspaces", workspaceId, "sources", filters] as const,
  source: (workspaceId: string, sourceId: string) => ["workspaces", workspaceId, "sources", sourceId] as const,
  conversations: (workspaceId: string) => ["workspaces", workspaceId, "conversations"] as const,
  artifacts: (workspaceId: string) => ["workspaces", workspaceId, "artifacts"] as const,
  memory: ["memory"] as const,
};
