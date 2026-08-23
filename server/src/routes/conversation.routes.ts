import { Router } from "express";

import { requireAuth } from "../middleware/require-auth.middleware.js";
import { asyncHandler } from "../utils/async-handler.js";
import { createConversation, deleteConversation, getConversationMessages, listConversations, streamChat } from "../controllers/conversation.controller.js";

export const conversationRoutes = Router({ mergeParams: true });
conversationRoutes.use(requireAuth);
conversationRoutes.post("/chat", asyncHandler(streamChat));
conversationRoutes.get("/conversations", asyncHandler(listConversations));
conversationRoutes.post("/conversations", asyncHandler(createConversation));
conversationRoutes.get("/conversations/:conversationId/messages", asyncHandler(getConversationMessages));
conversationRoutes.delete("/conversations/:conversationId", asyncHandler(deleteConversation));
