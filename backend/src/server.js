import "dotenv/config";

import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";

import { AI_PROVIDER } from "./config/provider.js";
import aiRoutes from "./routes/ai.routes.js";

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

app.use("/api/ai", aiLimiter, aiRoutes);

app.listen(PORT, "127.0.0.1", () => {
    console.log(
        `Server running at http://localhost:${PORT}` +
        ` (AI provider: ${AI_PROVIDER})`
    );
});
