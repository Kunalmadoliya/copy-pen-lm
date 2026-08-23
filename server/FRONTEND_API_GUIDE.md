# CopyPenLM Frontend API and Server Handoff Guide

> Generated from a full review of the current `server` package. This document is intended to be given to a frontend-building AI or frontend engineer.
>
> Important: this describes the code that exists today. A section marked **Planned / not mounted** is implemented internally or represented by validators, but the browser cannot call it through the current Express router.

## 1. Product Model

CopyPenLM is an AI learning workspace application.

A user owns one or more workspaces. A workspace can contain:

- Imported learning sources: PDF, website, YouTube, plain text, or Markdown.
- Processed source chunks used for retrieval.
- Conversations and messages.
- Learning artifacts such as summaries, flashcards, quizzes, mind maps, and reports.
- User memories stored in Mem0.

The intended product flow is:

```text
Sign in -> create/select workspace -> add sources -> wait for processing
-> ask questions with citations -> create learning artifacts
```

The current HTTP implementation exposes workspace, source, memory, health, and Better Auth routes. Conversation, chat, and artifact services exist in the server but are not currently mounted as HTTP routes.

## 2. Server Runtime

### Base URL

The server defaults to:

```text
http://localhost:8081
```

The port comes from `PORT`, defaulting to `8081`.

The frontend URL defaults to:

```text
http://localhost:3000
```

It comes from `CLIENT_URL` and is used for CORS.

### Client request rules

For authenticated browser requests:

- Use `credentials: "include"` so Better Auth cookies are sent.
- Send `Content-Type: application/json` for JSON bodies.
- Send `multipart/form-data` for PDF upload. Do not manually set its `Content-Type`; the browser must add the boundary.
- Use the server origin, not the client origin, for API calls.
- Treat `204` responses as having no JSON body.
- Dates returned by Express/Prisma are JSON ISO date strings.

Example client helper:

```ts
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8081";

export async function apiFetch<T>(path: string, init: RequestInit = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    credentials: "include",
    headers: {
      ...(init.body instanceof FormData
        ? {}
        : { "Content-Type": "application/json" }),
      ...init.headers,
    },
  });

  if (response.status === 204) return undefined as T;

  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload.error ?? "Request failed");
  }

  return payload as T;
}
```

### Current server middleware order

The application currently does this:

1. Loads environment variables.
2. Creates Express app.
3. Registers Better Auth at `/api/auth` and `/api/auth/*`.
4. Registers CORS.
5. Registers `/` and `/health`.
6. Registers Inngest at `/api/inngest`.
7. Registers workspace and memory routes.
8. Registers the error handler.
9. Starts listening.

Important implementation issue: `express.json()` is not registered in `src/index.ts`. JSON request bodies may therefore be unavailable to workspace, source, import, and memory controllers until the server adds:

```ts
app.use(express.json());
```

A frontend should still send JSON correctly, but a backend fix is required for those requests to work reliably.

## 3. Authentication

Authentication is provided by Better Auth.

### Better Auth route

```text
ALL /api/auth
ALL /api/auth/*splat
```

The server delegates these requests to Better Auth's Node handler. The application does not define explicit login/logout/session controller functions.

The exact available auth subroutes are owned by the installed Better Auth configuration and should be discovered from Better Auth's client/API conventions. The server config enables Google provider support when credentials are present.

### Authenticated API behavior

Workspace, source, and memory routes use `requireAuth`.

The middleware:

1. Reads request headers/cookies.
2. Calls `auth.api.getSession`.
3. Returns `401` when no user session exists.
4. Attaches the session to `req.session` when valid.
5. Continues to the controller.

Unauthenticated response:

```json
{
  "error": "Unauthorized"
}
```

Status: `401`.

Workspace access is checked using both the workspace ID and authenticated user ID. A workspace belonging to another user appears as not found.

Memory list/create calls use the authenticated user ID. Current memory update/delete code does not enforce ownership in the service layer; see the security caveats section.

## 4. Response and Error Contract

### Successful responses

| Status | Meaning |
|---:|---|
| `200` | Successful read or update |
| `201` | Resource created |
| `204` | Successful deletion, empty response body |

### Common error body

```json
{
  "error": "Human-readable message"
}
```

### Validation error body

```json
{
  "error": "Validation failed",
  "details": {
    "title": ["Title is required"],
    "content": ["Content is required"]
  }
}
```

`details` is a field-to-array-of-messages map produced by `getZodFieldErrors`.

### Error statuses

| Status | Typical cause |
|---:|---|
| `400` | Invalid Zod input, invalid upload, Multer error, selected Cloudinary upload error |
| `401` | No valid Better Auth session |
| `404` | Workspace/source/artifact not found in requested scope |
| `409` | Supported by `ConflictError`, but no current mounted route uses it |
| `500` | Unhandled server or integration error |

Do not assume every backend failure has a detailed machine-readable code. The current contract is primarily the `error` string and optional `details` map.

## 5. Public Endpoints

### GET `/`

Basic server smoke test.

Response: `200` plain text.

```text
Hello, World!
```

### GET `/health`

Health check.

Response: `200`.

```json
{
  "status": "ok"
}
```

## 6. Workspace API

Base path:

```text
/api/workspaces
```

Every workspace route requires authentication.

### Workspace type

```ts
type ChatModel = "gpt-4o-mini" | "gpt-4o";

type Workspace = {
  id: string;
  userId?: string;
  title: string;
  description: string | null;
  icon: string | null;
  defaultModel: ChatModel | string;
  createdAt: string;
  updatedAt: string;
};
```

The repository's selected response fields may omit `userId`. The database has it, but the frontend should not require it unless it is present in the actual response.

### Workspace input rules

```ts
type CreateWorkspaceBody = {
  title: string;                 // trimmed, 1-120 characters
  description?: string;          // trimmed, max 500 characters
  icon?: string;                 // trimmed, max 8 characters
  defaultModel?: ChatModel;      // defaults in DB to gpt-4o-mini
};

type UpdateWorkspaceBody = Partial<CreateWorkspaceBody>;
```

An update must include at least one field. Empty `{}` is invalid.

Zod objects strip unknown fields by default. The frontend should send only the fields above.

### GET `/api/workspaces`

Lists workspaces owned by the signed-in user.

Request:

```http
GET /api/workspaces
Cookie: Better Auth session cookie
```

Response: `200`, array of workspace records.

Ordering is repository-controlled and should not be assumed by the UI unless confirmed from the current repository implementation. The workspace repository is the source of truth for query ordering and selected fields.

### POST `/api/workspaces`

Creates a workspace.

Request:

```http
POST /api/workspaces
Content-Type: application/json
```

```json
{
  "title": "Biology revision",
  "description": "Notes for the spring exam",
  "icon": "BIO",
  "defaultModel": "gpt-4o-mini"
}
```

Only `title` is required.

Response: `201`, created workspace record.

### GET `/api/workspaces/:workspaceId`

Loads one workspace owned by the current user.

Response: `200`, workspace record.

If the ID is invalid or the workspace is not owned by the user:

```json
{
  "error": "Workspace not found"
}
```

Status: `404` for a valid-looking but absent/unowned workspace; `400` for an invalid empty path value.

### PATCH `/api/workspaces/:workspaceId`

Updates one or more workspace fields.

Example:

```json
{
  "title": "Biology and genetics",
  "defaultModel": "gpt-4o"
}
```

Response: `200`, updated workspace record.

The service first checks ownership, then updates by workspace ID.

### DELETE `/api/workspaces/:workspaceId`

Deletes the workspace.

Response: `204`, empty body.

Because the Prisma relations use cascading deletes, related sources, chunks, conversations, messages, and artifacts are deleted from PostgreSQL. Pinecone vector namespace cleanup is currently commented out, so external vectors may remain.

## 7. Source API

Base path:

```text
/api/workspaces/:workspaceId/sources
```

Source routes are nested under the authenticated workspace router. The source router uses `mergeParams: true` so it can read `workspaceId`.

Every source operation first verifies workspace ownership, except the lower-level external integration operations that run only after that check.

### Source type and status

```ts
type SourceType = "PDF" | "WEBSITE" | "YOUTUBE" | "TEXT" | "MARKDOWN";
type SourceStatus = "PENDING" | "PROCESSING" | "READY" | "FAILED";
```

### Source response

```ts
type SourceMetadata = Record<string, unknown> | null;

type Source = {
  id: string;
  workspaceId: string;
  type: SourceType;
  title: string;
  content: string | null;
  url: string | null;
  status: SourceStatus;
  metadata: SourceMetadata;
  createdAt: string;
  updatedAt: string;
};
```

Source content may be `null`, especially for a PDF when upload-time extraction failed. The frontend should display processing status rather than assuming content is immediately available.

### Source lifecycle

```text
PENDING -> PROCESSING -> READY
                    \-> FAILED
```

The create/import endpoint returns after creating the database record and enqueueing processing. Processing is asynchronous.

Recommended UI behavior:

- Immediately add the returned source to the list.
- Show a pending/processing indicator.
- Refresh or poll the source record/list until `READY` or `FAILED`.
- On `FAILED`, show `metadata.processingError` if available.
- Do not block the entire workspace while one source processes.

### GET `/api/workspaces/:workspaceId/sources`

Lists sources for a workspace.

Optional query parameters:

| Parameter | Values | Meaning |
|---|---|---|
| `q` | string | Trimmed text search over source title/content |
| `type` | `PDF`, `WEBSITE`, `YOUTUBE`, `TEXT`, `MARKDOWN` | Exact type filter |
| `status` | `PENDING`, `PROCESSING`, `READY`, `FAILED` | Exact status filter |

Example:

```text
GET /api/workspaces/ws_123/sources?q=mitosis&type=PDF&status=READY
```

Response: `200`, array of source records.

The source repository controls ordering.

### POST `/api/workspaces/:workspaceId/sources`

Creates a text or Markdown source.

Only these two discriminated bodies are valid:

```json
{
  "type": "TEXT",
  "title": "Class notes",
  "content": "The cell cycle has four major phases..."
}
```

```json
{
  "type": "MARKDOWN",
  "title": "Revision outline",
  "content": "# Cell cycle\n\n- G1\n- S\n- G2\n- M"
}
```

Rules:

- `type` must be exactly `TEXT` or `MARKDOWN`.
- `title` is trimmed and must be 1-200 characters.
- `content` is trimmed and must be non-empty.

Response: `201`, source with initial status `PENDING`.

The service then sends a `source/created` event to Inngest. Source processing reuses the stored content, creates chunks, generates embeddings, and indexes them.

### POST `/api/workspaces/:workspaceId/sources/upload`

Uploads a PDF.

Request: `multipart/form-data`.

Required file field:

```text
file
```

Optional text field:

```text
title
```

Example browser code:

```ts
const form = new FormData();
form.append("file", pdfFile);
form.append("title", "Lecture 4 notes");

const source = await apiFetch<Source>(
  `/api/workspaces/${workspaceId}/sources/upload`,
  { method: "POST", body: form },
);
```

Upload rules:

- MIME type must be exactly `application/pdf`.
- Maximum size is 10 MiB (`10 * 1024 * 1024` bytes).
- Multer stores the file in memory.
- The server uploads the file to Cloudinary as a raw resource.
- The server attempts extraction immediately and can retry extraction during background processing.
- Default title is the original filename without a `.pdf` extension.

Response: `201`, source with status `PENDING`.

PDF metadata normally includes:

```json
{
  "fileUrl": "https://...",
  "fileName": "lecture.pdf",
  "fileSize": 123456,
  "publicId": "chaibook/pdfs/...",
  "resourceType": "raw",
  "pageCount": 4
}
```

`pageCount` may be absent when extraction did not succeed during upload.

Upload failures commonly return `400`:

```json
{ "error": "Only PDF files are allowed" }
```

or a Multer size/error message.

### POST `/api/workspaces/:workspaceId/sources/import/website`

Scrapes a website through Firecrawl and saves the resulting Markdown as a source.

Request:

```json
{
  "url": "https://example.com/article",
  "title": "Optional display title"
}
```

Rules:

- `url` must be a valid URL according to Zod URL validation.
- `title` is optional and max 200 characters.
- If no title is supplied, the server uses Firecrawl's title, then the source URL.

The source is stored as type `WEBSITE`, with scraped Markdown in `content`, the scraped source URL in `url`, and metadata like:

```json
{
  "importedFrom": "https://example.com/article"
}
```

Website scraping happens synchronously before the response. A slow or failed Firecrawl call delays/fails the request.

Response: `201`, source with status `PENDING`.

A missing or invalid Firecrawl configuration can result in `500` or integration-specific error behavior.

### POST `/api/workspaces/:workspaceId/sources/import/youtube`

Retrieves a YouTube transcript and saves it as a source.

Request:

```json
{
  "url": "https://www.youtube.com/watch?v=VIDEO_ID",
  "title": "Optional lecture title"
}
```

Rules:

- `url` must be a non-empty string.
- The YouTube helper parses supported YouTube URL forms and retrieves a transcript.
- The schema does not itself require a URL host or format; the helper determines whether it is usable.

The source is stored as type `YOUTUBE`, with transcript text in `content`, original URL in `url`, and metadata:

```json
{
  "videoId": "VIDEO_ID"
}
```

Default title:

```text
YouTube: VIDEO_ID
```

Response: `201`, source with status `PENDING`.

Transcript retrieval is synchronous before the response.

### GET `/api/workspaces/:workspaceId/sources/:sourceId`

Loads one source belonging to the workspace.

Response: `200`, source record.

If missing or not in the workspace:

```json
{ "error": "Source not found" }
```

Status: `404`.

### DELETE `/api/workspaces/:workspaceId/sources/:sourceId`

Deletes one source after checking workspace ownership.

Response: `204`, empty body.

Database chunks cascade-delete with the source. Current service code does not delete the corresponding Pinecone vectors, so retrieval vectors can remain externally.

### POST `/api/workspaces/:workspaceId/sources/bulk-delete`

Deletes multiple sources sequentially.

Request:

```json
{
  "sourceIds": ["source_1", "source_2"]
}
```

Rules:

- `sourceIds` must be an array.
- It must contain at least one non-empty trimmed string.

Response: `204`, empty body.

Deletion is not transactional. If a later ID fails, earlier IDs may already be deleted.

## 8. Memory API

Base path:

```text
/api/memory
```

Memory data is stored in Mem0, not PostgreSQL.

### Memory response

```ts
type Memory = {
  id: string;
  memory: string;
  createdAt: string;
  updatedAt: string;
  metadata: Record<string, unknown> | null;
  categories: string[];
  source: "manual" | "learned";
};
```

The Mem0 adapter normalizes provider responses into this shape. Some provider fields may be absent or normalized to defaults.

### GET `/api/memory`

Lists memories for the authenticated user.

Response: `200`, array of normalized memories.

When `MEM0_API_KEY` is absent, the Mem0 list helper returns an empty array. This can make the UI appear to have no memories even though memory mutation calls will not work.

### POST `/api/memory`

Creates a manually authored memory.

Request:

```json
{
  "memory": "I learn best with visual diagrams and short quizzes."
}
```

Rules:

- Trimmed.
- Minimum 1 character.
- Maximum 2,000 characters.

The service calls Mem0 with inference disabled and metadata:

```json
{
  "source": "manual"
}
```

Response: `201`, provider-created/normalized memory record.

### PATCH `/api/memory/:memoryId`

Updates memory text.

Request:

```json
{
  "memory": "I learn best with visual diagrams and practice quizzes."
}
```

Response: `200`, updated memory record.

The current service accepts `userId` but does not use it to verify that the memory ID belongs to the current user. This is a backend ownership gap.

### DELETE `/api/memory/:memoryId`

Deletes a Mem0 memory by ID.

Response: `204`, empty body.

The current controller calls deletion by ID without a user ownership check. Treat this as a backend issue before exposing arbitrary memory IDs in a multi-user production UI.

## 9. Inngest and Asynchronous Processing

### Framework endpoint

```text
/api/inngest
```

The route is handled by the Inngest Express adapter and is not protected by `requireAuth`.

It is infrastructure-facing rather than a normal frontend data API. The browser should not call it directly.

### Registered functions

The exported function list currently includes:

- `processSource`
- `summarizeConversation`

A `generateArtifact` function is defined but omitted from the exported list, so artifact events currently have no registered consumer.

### Source processing event

Source creation sends:

```json
{
  "name": "source/created",
  "data": {
    "sourceId": "source-id",
    "workspaceId": "workspace-id"
  }
}
```

The source worker:

1. Marks the source `PROCESSING`.
2. Uses existing source content or downloads/extracts a PDF from Cloudinary.
3. Deletes existing chunks.
4. Chunks text, with page-aware metadata for PDF pages.
5. Generates `text-embedding-3-small` embeddings.
6. Upserts vectors into Pinecone using the workspace namespace.
7. Stores chunks and marks source `READY`.
8. Stores `metadata.processingError` and marks source `FAILED` on error.

The worker is configured for three retries.

Typical ready metadata can include:

```json
{
  "chunkCount": 12,
  "indexedAt": "2026-08-23T12:00:00.000Z"
}
```

### Conversation summary event

The conversation system can send:

```json
{
  "name": "conversation/summarize",
  "data": {
    "conversationId": "conversation-id"
  }
}
```

The worker creates a rolling OpenAI summary and sends the latest 16 messages to Mem0 for inferred memory extraction. It has two retries.

## 10. Planned / Not Mounted HTTP Contracts

These are important for frontend architecture but are not currently callable from the browser because no route/controller is registered.

### Chat service

`src/services/chat.services.ts` contains the intended RAG chat workflow:

1. Verify workspace ownership.
2. Choose requested model or workspace `defaultModel`.
3. Extract latest user text from AI SDK `UIMessage[]`.
4. Find or create a conversation.
5. Persist the user message.
6. Retrieve relevant Pinecone source chunks.
7. Search relevant Mem0 memories.
8. Build a system prompt from source context, conversation summary, memories, and optional web-search instructions.
9. Stream the assistant result through the AI SDK UI message stream.
10. Set `X-Conversation-Id` on the response.
11. Persist assistant content/citations after completion.
12. Generate a title if needed.
13. Enqueue summarization every eight messages.
14. Start inferred memory extraction.

The chat validator describes a likely body:

```ts
type ChatBody = {
  conversationId?: string;
  messages: Array<Record<string, unknown>>;
  model?: "gpt-4o-mini" | "gpt-4o";
  webSearch?: boolean;
};
```

No current route exposes this body. Do not implement a frontend request to a guessed chat path without first adding and documenting the route.

When web search is enabled and `TAVILY_API_KEY` exists, the model can use a `web_search` tool, with up to three model steps. Web citations are labeled `[W1]`, `[W2]`, and so on.

### Conversation validator

The unmounted validator includes:

```ts
type ConversationPath = {
  workspaceId: string;
  conversationId: string;
};

type CreateConversationBody = {
  title?: string; // trimmed, 1-120 characters
};
```

No conversation routes are currently registered.

### Artifact service

`src/services/artifact.services.ts` implements internal artifact creation, listing, lookup, deletion, and processing.

The intended body is:

```ts
type ArtifactType =
  | "SUMMARY"
  | "TAKEAWAYS"
  | "FLASHCARDS"
  | "QUIZ"
  | "MINDMAP"
  | "REPORT";

type CreateArtifactBody = {
  type: ArtifactType;
  title?: string;      // trimmed, 1-120 characters
  sourceIds?: string[];
};
```

The service gathers only `READY` sources, optionally restricted by `sourceIds`. It rejects creation when there are no ready sources or no extracted content.

The intended artifact lifecycle is:

```text
PENDING -> PROCESSING -> READY
                    \-> FAILED
```

The intended generated content shapes are:

```ts
type SummaryContent = { markdown: string };
type TakeawaysContent = { items: string[] };
type FlashcardsContent = {
  cards: Array<{ front: string; back: string }>;
};
type QuizContent = {
  questions: Array<Record<string, unknown>>;
};
type MindmapContent = {
  nodes: Array<Record<string, unknown>>;
  edges: Array<Record<string, unknown>>;
};
type ReportContent = {
  markdown: string;
  sections: Array<Record<string, unknown>>;
};
```

The `generateArtifact` Inngest worker is defined but not registered. Artifact creation therefore cannot complete through the current event pipeline.

No artifact routes are mounted. The frontend should treat artifact screens as future work unless routes are added.

## 11. Database Domain Model

The source of truth is `prisma/schema.prisma`.

### User

Better Auth user record.

Key fields: `id`, `name`, `email`, `emailVerified`, optional `image`, timestamps.

Relations: sessions, accounts, workspaces.

### Session

Better Auth session record with expiration, token, user agent, IP address, and user relation.

### Account

Better Auth provider/account record. Supports password and OAuth token fields.

### Verification

Better Auth verification record for identifier/value/expiration workflows.

### Workspace

```ts
type WorkspaceRecord = {
  id: string;
  userId: string;
  title: string;
  description: string | null;
  icon: string | null;
  defaultModel: string;
  createdAt: Date;
  updatedAt: Date;
};
```

Relations: owner user, sources, conversations, artifacts.

Deleting a workspace cascades related PostgreSQL rows.

### Source

Fields: `id`, `workspaceId`, `type`, `title`, optional `content`, optional `url`, `status`, optional JSON `metadata`, timestamps.

Indexes support workspace, type, and status filtering.

### SourceChunk

Fields: `id`, `sourceId`, integer `index`, chunk `content`, optional `tokenCount`, optional JSON metadata, timestamp.

The pair `(sourceId, index)` is unique.

### Conversation

Fields: `id`, `workspaceId`, optional `title`, optional rolling `summary`, `summaryMessageCount`, optional `summarizedAt`, timestamps.

### Message

Fields: `id`, `conversationId`, `role`, `content`, optional JSON `citations`, timestamp.

Roles:

```text
USER | ASSISTANT
```

### LearningArtifact

Fields: `id`, `workspaceId`, `type`, `title`, optional JSON `content`, PostgreSQL string array `sourceIds`, `status`, optional JSON metadata, timestamps.

Artifact types:

```text
SUMMARY | TAKEAWAYS | FLASHCARDS | QUIZ | MINDMAP | REPORT
```

### Test

A leftover simple `Test` model with an integer auto-increment ID and string field. It is unrelated to the product domain and should not drive frontend features.

## 12. File-by-File Server Map

This section explains what each reviewed source/config file does and whether it directly affects frontend behavior.

### Application and routes

#### `src/index.ts`

Express bootstrap. Loads dotenv, creates the app, configures Better Auth, CORS, root/health endpoints, Inngest, application routers, error handling, and the HTTP listener. It currently does not call `express.json()`.

Frontend impact: base URL, CORS credentials, auth path, health endpoint, and the JSON body parsing bug.

#### `src/routes/index.ts`

Central router registration. Nests source routes under `/:workspaceId/sources`, mounts workspace routes at `/api/workspaces`, and memory routes at `/api/memory`.

Frontend impact: confirms the complete currently mounted product API surface.

#### `src/routes/workspace.routes.ts`

Defines authenticated workspace CRUD routes:

- `GET /`
- `POST /`
- `GET /:workspaceId`
- `PATCH /:workspaceId`
- `DELETE /:workspaceId`

#### `src/routes/source.routes.ts`

Defines source upload/import/list/create/read/delete/bulk-delete routes. Uses `mergeParams` to receive `workspaceId` from the parent router.

#### `src/routes/memory.routes.ts`

Defines authenticated memory list/create/update/delete routes.

### Controllers

#### `src/controllers/workspace.controller.ts`

Parses workspace IDs and create/update bodies with Zod, converts failures to `ValidationError`, delegates to workspace services, and selects HTTP status codes.

#### `src/controllers/source.controller.ts`

Parses workspace/source IDs, source list filters, text/Markdown creation, bulk deletion, PDF upload, website import, and YouTube import. PDF/website/YouTube use direct Zod `.parse()` and therefore rely on the central Zod error handler.

#### `src/controllers/memory.controller.ts`

Parses memory IDs and memory bodies, calls Mem0-backed services, returns JSON or `204` for deletion.

### Middleware and errors

#### `src/middleware/require-auth.middleware.ts`

Resolves the Better Auth session from request headers/cookies. Returns `401` or attaches `req.session`.

#### `src/middleware/upload.middleware.ts`

Configures Multer memory storage, accepts one `file` field, accepts only exact `application/pdf`, and limits files to 10 MiB.

#### `src/middleware/error-handler.middleware.ts`

Converts `AppError`, Zod errors, Multer errors, non-PDF upload errors, and a known Cloudinary permission error into JSON. Unknown errors are logged and return `{ "error": "Internal server error" }` with `500`.

#### `src/types/app-error.ts`

Defines the application error hierarchy: `AppError`, `NotFoundError`, `ValidationError`, `UnauthorizedError`, and `ConflictError`.

#### `src/utils/async-handler.ts`

Wraps async Express handlers and forwards rejected promises to `next`.

#### `src/utils/zod-error.ts`

Converts Zod issues into a field error map used in validation responses.

#### `src/utils/chat-message.ts`

Extracts text from AI SDK UI messages and creates conversation titles. This supports the unmounted chat service.

### Services

#### `src/services/workspace.services.ts`

Checks workspace ownership and orchestrates workspace list/create/update/delete repository calls. Pinecone namespace deletion is commented out.

#### `src/services/source.services.ts`

Checks workspace ownership, creates text/Markdown records, runs website/PDF/YouTube ingestion, persists sources, and enqueues source processing. Bulk delete loops sequentially.

#### `src/services/source-processing.services.ts`

Background source pipeline. Extracts PDF/text content, chunks it, creates embeddings, stores chunks, writes vectors to Pinecone, and updates source processing status/metadata.

#### `src/services/memory.services.ts`

Thin wrappers for manual Mem0 creation and update. Manual creation sets `infer: false` and `source: manual`. Update currently reserves but does not use user ID.

#### `src/services/chat.services.ts`

Unreachable chat use case containing conversation resolution, RAG retrieval, memory lookup, streaming generation, citations, persistence, summaries, title generation, web search, and inferred memory logic.

#### `src/services/conversation-memory.services.ts`

Loads conversations/messages, generates rolling summaries, stores summary metadata, and sends recent messages to Mem0 for inferred memory extraction.

#### `src/services/artifact.services.ts`

Unreachable artifact use case for workspace-scoped artifact list/get/create/delete and worker-side artifact processing.

#### `src/services/artifact-generation.services.ts`

Gathers ready source context and generates typed AI artifact JSON for summary, takeaways, flashcards, quiz, mind map, and report outputs.

### Repositories

#### `src/repository/workspace.repository.ts`

Prisma access for workspace list/find/create/update/delete and selected workspace response fields.

#### `src/repository/source.repository.ts`

Prisma access for source list/filter, find, create, update, and delete.

#### `src/repository/source-chunk.repository.ts`

Deletes chunks, creates chunks in a transaction, and lists chunks.

#### `src/repository/conversation.repository.ts`

Prisma access for conversation creation, lookup, update, summaries, ordering, and timestamps.

#### `src/repository/message.repository.ts`

Persists messages, loads message history, and counts messages.

#### `src/repository/artifact.repository.ts`

Prisma access for artifact list/find/create/update/delete and selected artifact fields.

### Infrastructure libraries

#### `src/lib/auth.ts`

Configures Better Auth with Prisma adapter, trusted origin, session secret, base URL, and optional Google provider.

Frontend impact: auth cookie/session behavior and Google sign-in availability.

#### `src/lib/session.ts`

Exports/infer types for the Better Auth session used on Express requests.

#### `src/lib/db.ts`

Creates Prisma 7 client with PostgreSQL driver adapter and a development singleton.

#### `src/lib/ai-config.ts`

Central AI constants: supported chat models, embedding configuration, chunking values, retrieval values, and summary settings.

#### `src/lib/openai.ts`

Creates the OpenAI client used for embeddings and AI generation.

#### `src/lib/pinecone.ts`

Creates/uses the Pinecone client, workspace namespaces, vector upsert/delete/query operations.

#### `src/lib/rag/retrieve.ts`

Runs vector retrieval and builds the chat system prompt from retrieved source context and other context sections.

#### `src/lib/cloudinary.ts`

Configures Cloudinary, uploads PDF buffers as raw files, and creates signed download URLs for background extraction.

#### `src/lib/pdf.ts`

Downloads PDFs and extracts text/page information. The chunk pipeline uses page-aware metadata where possible.

#### `src/lib/firecrawl.ts`

Calls Firecrawl to scrape a website and returns title, Markdown, and source URL.

#### `src/lib/youtube.ts`

Parses YouTube URLs/IDs and fetches transcript text.

#### `src/lib/mem0.ts`

Creates the Mem0 client when configured and provides normalized memory list/add/update/delete/search/inferred-memory helpers.

#### `src/lib/tavily.ts`

Calls Tavily web search and formats search results for the optional chat web-search tool.

#### `src/lib/chunking.ts`

Chunks text recursively and keeps PDF page boundaries/metadata. Default source processing uses approximately 1,000-character chunks.

#### `src/lib/source-events.ts`

Sends the `source/created` Inngest event.

#### `src/lib/conversation-events.ts`

Sends the `conversation/summarize` Inngest event.

#### `src/lib/artifact-events.ts`

Sends the `artifact/generate` Inngest event.

### Inngest

#### `src/inngest/client.ts`

Defines the Inngest client and typed event declarations for source processing, conversation summarization, and artifact generation.

#### `src/inngest/index.ts`

Defines source-processing, conversation-summary, and artifact-generation functions. Only source processing and conversation summary are exported in the active function list.

### Validators

#### `src/validators/workspace.validator.ts`

Defines supported chat models, workspace create/update body schemas, and workspace ID validation.

#### `src/validators/source.validator.ts`

Defines source types/statuses, list filters, text/Markdown creation, website/YouTube imports, bulk deletion, and planned reprocess/web-search contracts.

#### `src/validators/memory.validator.ts`

Defines memory ID and memory text validation. Memory text is trimmed, required, and capped at 2,000 characters.

#### `src/validators/chat.validator.ts`

Defines unmounted conversation path, chat body, and create-conversation schemas.

#### `src/validators/artifact.validator.ts`

Defines unmounted artifact path and create-artifact schemas.

### Configuration and project files

#### `package.json`

Declares the server as a native ESM TypeScript package. Important scripts:

```text
npm run dev    -> tsx watch src/index.ts
npm run build  -> tsc
npm run start  -> node dist/index.js
```

Dependencies include Express, Better Auth, Prisma, PostgreSQL, Zod, Multer, OpenAI/AI SDK, Pinecone, Mem0, Firecrawl, Cloudinary, Tavily, YouTube transcript, and Inngest.

There are no test scripts in the current package.

#### `prisma.config.ts`

Loads `DATABASE_URL`, points Prisma at `prisma/schema.prisma`, and configures the migrations directory.

#### `prisma/schema.prisma`

Defines the PostgreSQL data model, enums, relations, indexes, cascade behavior, and generated Prisma client output.

#### `README.md`

Describes setup, environment variables, architecture, current API summary, database model, and known gaps. Some README statements are stale relative to the current source, so this document and the actual route files should be preferred for frontend implementation.

#### `tsconfig.json`

TypeScript compiler configuration for the server. Use it as the source of truth for module resolution, strictness, target, and included files when adding server code.

#### `skills-lock.json`

Tooling/skill lock metadata for the server repository. It does not define frontend API behavior.

#### `.env`

Local environment values for database/auth/integrations. Never expose secrets to the browser. Only explicitly public client configuration such as the API base URL should be copied into client environment variables.

#### `.gitignore`

Lists files/directories excluded from version control, typically dependencies, generated output, environment files, and build output.

#### `prisma/migrations/*`

Versioned SQL migration history for the Better Auth tables, workspace/source/conversation/artifact domain, and initial test content. Migrations are backend deployment artifacts, not browser API contracts.

## 13. Environment Dependencies

The backend uses these services:

| Service | Used for | Frontend-visible effect |
|---|---|---|
| PostgreSQL | Users, workspaces, sources, chunks, conversations, artifacts | CRUD availability |
| Better Auth | Sessions and sign-in | Cookies and auth redirects/API responses |
| OpenAI | Embeddings, summaries, generated content/chat | Processing or AI failures |
| Pinecone | Source vector search/indexing | RAG readiness and chat retrieval |
| Cloudinary | PDF storage/download | PDF upload and retry extraction |
| Firecrawl | Website import | Website import latency/failures |
| YouTube transcript package | YouTube import | Transcript availability |
| Mem0 | User memories and learned memory | Memory list/search/mutation |
| Tavily | Optional web search in chat | Web citations when chat is mounted |
| Inngest | Background workers | PENDING/PROCESSING/READY/FAILED lifecycle |

Root Docker Compose currently provisions PostgreSQL with the `pgvector/pgvector:pg16` image. It does not run the server, Inngest, Pinecone, Cloudinary, OpenAI, Mem0, Firecrawl, or Tavily.

## 14. Frontend Build Recommendations

Build the currently callable UI around these areas:

1. Authentication screens using Better Auth's client conventions.
2. Workspace switcher/list/create/edit/delete.
3. Workspace source library with type/status filters and text search.
4. Add source dialog with separate text, Markdown, PDF, website, and YouTube flows.
5. Source processing status indicators and retry/refresh behavior.
6. Source detail view that handles `content: null` and `FAILED` status.
7. Memory list/create/edit/delete UI with clear unavailable/integration error states.
8. Health/error handling and session-expired handling.

Keep chat and artifacts behind feature flags or placeholder states until corresponding HTTP routes are mounted. The backend contains useful internal contracts, but guessing paths such as `/chat`, `/conversations`, or `/artifacts` will produce frontend calls that currently return `404`.

### Suggested source status copy

| Status | UI meaning |
|---|---|
| `PENDING` | Uploaded/imported; waiting for processing |
| `PROCESSING` | Extracting, chunking, embedding, or indexing |
| `READY` | Available for retrieval/use |
| `FAILED` | Processing failed; inspect metadata/error and offer retry once supported |

### Polling guidance

There is no dedicated source-processing status endpoint. Poll:

```text
GET /api/workspaces/:workspaceId/sources/:sourceId
```

or refresh the source list. Use a modest interval and stop after `READY` or `FAILED`.

## 15. Known Backend Gaps and Risks

These are important to communicate to any frontend-building AI:

1. `express.json()` is missing, so JSON body routes may fail until fixed.
2. Chat routes/controllers are absent.
3. Conversation routes/controllers are absent.
4. Artifact routes/controllers are absent.
5. Artifact generation is defined but not exported to Inngest.
6. Source deletion does not remove Pinecone vectors.
7. Workspace deletion does not remove Pinecone vectors.
8. Bulk deletion is sequential and non-transactional.
9. Source database creation and event enqueueing are not one transaction.
10. Website scraping, YouTube transcript retrieval, and Cloudinary upload are synchronous before `201`.
11. Memory listing can return `[]` without a Mem0 key, while mutation calls require Mem0.
12. Memory update/delete do not currently verify ownership by user.
13. CORS allows one configured origin and uses credentials.
14. Better Auth falls back to `super-secret` when no secret is configured; this is unsuitable for production.
15. There are no server tests or test scripts.
16. The README contains stale gap statements; route/source code is more current.
17. A current TypeScript diagnostic may exist around `pg` type compatibility in `src/lib/db.ts` due to nested `@types/pg` versions.
18. The `Test` Prisma model is leftover and unrelated.

## 16. Minimal API Type Summary

```ts
export type ChatModel = "gpt-4o-mini" | "gpt-4o";

export type SourceType =
  | "PDF"
  | "WEBSITE"
  | "YOUTUBE"
  | "TEXT"
  | "MARKDOWN";

export type SourceStatus =
  | "PENDING"
  | "PROCESSING"
  | "READY"
  | "FAILED";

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

export type ApiError = {
  error: string;
  details?: Record<string, string[]>;
};
```

## 17. Endpoint Checklist

| Implemented now | Method | Path |
|---|---|---|
| Yes | `GET` | `/` |
| Yes | `GET` | `/health` |
| Yes | `ALL` | `/api/auth` and `/api/auth/*splat` |
| Yes | `GET` | `/api/workspaces` |
| Yes | `POST` | `/api/workspaces` |
| Yes | `GET` | `/api/workspaces/:workspaceId` |
| Yes | `PATCH` | `/api/workspaces/:workspaceId` |
| Yes | `DELETE` | `/api/workspaces/:workspaceId` |
| Yes | `GET` | `/api/workspaces/:workspaceId/sources` |
| Yes | `POST` | `/api/workspaces/:workspaceId/sources` |
| Yes | `GET` | `/api/workspaces/:workspaceId/sources/:sourceId` |
| Yes | `DELETE` | `/api/workspaces/:workspaceId/sources/:sourceId` |
| Yes | `POST` | `/api/workspaces/:workspaceId/sources/bulk-delete` |
| Yes | `POST` | `/api/workspaces/:workspaceId/sources/upload` |
| Yes | `POST` | `/api/workspaces/:workspaceId/sources/import/website` |
| Yes | `POST` | `/api/workspaces/:workspaceId/sources/import/youtube` |
| Yes | `GET` | `/api/memory` |
| Yes | `POST` | `/api/memory` |
| Yes | `PATCH` | `/api/memory/:memoryId` |
| Yes | `DELETE` | `/api/memory/:memoryId` |
| Infrastructure | Framework-managed | `/api/inngest` |
| No | - | Conversation HTTP routes |
| No | - | Chat HTTP route |
| No | - | Artifact HTTP routes |

## 18. Source Review Scope

The guide was based on the complete text source set under `server/src`, the Prisma schema/configuration, package metadata, server README, migration structure, and root PostgreSQL Docker configuration. Generated Prisma client output and dependency directories were treated as generated/vendor artifacts rather than hand-authored application files.
