import "dotenv/config";
import express from "express";
import {auth} from "./lib/auth.js";
import {toNodeHandler} from "better-auth/node";
import cors from "cors";
import {env} from "prisma/config";
import { registerRoutes } from "./routes/index.js";
import { serve } from "inngest/express";
import { errorHandler } from "./middleware/error-handler.middleware.js";
import { inngest } from "./inngest/client.js";
import { functions } from "./inngest/index.js";


const app = express();
const PORT = process.env.PORT || 8081;
const clientUrl = process.env.CLIENT_URL || "http://localhost:3000"; // Default to localhost:3000 if CLIENT_URL is not set

app.use(  
  cors({
    origin: clientUrl,
    credentials: true,
  }),
);

app.use(express.json({ limit: "10mb" }));

app.all(["/api/auth", "/api/auth/*splat"], toNodeHandler(auth));

app.get("/", (req, res) => {
  res.send("Hello, World!");
});

app.get("/health", (req, res) => {
  res.send({status: "ok"});
});

app.use("/api/inngest", serve({ client: inngest, functions }));
registerRoutes(app);
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Server is running on port http://localhost:${PORT}`);
});
