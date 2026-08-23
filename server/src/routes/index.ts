import type { Express } from "express";
import { memoryRoutes } from "./memory.routes.js";
import { sourceRoutes } from "./source.routes.js";
import { workspaceRoutes } from "./workspace.routes.js";
import { conversationRoutes } from "./conversation.routes.js";
import { artifactRoutes } from "./artifact.routes.js";

export function registerRoutes(app: Express): void {
    workspaceRoutes.use("/:workspaceId/sources", sourceRoutes);
    app.use("/api/workspaces", workspaceRoutes);
    app.use("/api/workspaces/:workspaceId", conversationRoutes);
    app.use("/api/workspaces/:workspaceId/artifacts", artifactRoutes);
    app.use("/api/memory", memoryRoutes);
}