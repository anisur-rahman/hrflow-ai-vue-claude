import "dotenv/config";

import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";

import { AI_PROVIDER } from "./config/provider.js";
import aiRoutes from "./routes/ai.routes.js";
import documentsRoutes from "./routes/documents.routes.js";
import { handleListModels } from "./controllers/ai.controller.js";

const app = express();

const PORT = process.env.PORT || 3000;

app.use(helmet());

app.use(cors({
    origin: process.env.FRONTEND_URL
        || "http://localhost:5173"
}));

app.use(express.json({
    limit: "512kb"
}));

const aiLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 10,
    message: {
        success: false,
        error: "Too many requests. Try again shortly."
    }
});

app.get("/api/health", (req, res) => {
    res.json({
        status: "OK",
        application: "HRFlow AI Assistant",
        mode: AI_PROVIDER
    });
});

// Not rate limited: the app loads this once and it does not call an AI model.
app.get("/api/models", handleListModels);

app.use("/api/ai", aiLimiter, aiRoutes);

// Uploads run the embedding model, so they are rate limited too.
const documentsLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 30,
    message: {
        success: false,
        error: "Too many document requests. Try again shortly."
    }
});

app.use("/api/documents", documentsLimiter, documentsRoutes);

app.listen(PORT, "127.0.0.1", () => {
    console.log(
        `Server running at http://localhost:${PORT}` +
        ` (AI provider: ${AI_PROVIDER})`
    );
});
