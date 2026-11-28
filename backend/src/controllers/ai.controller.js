import Anthropic from "@anthropic-ai/sdk";

import { generateAIResponse }
    from "../services/ai.service.js";

import { prompts }
    from "../prompts/ai.prompts.js";

export async function handleAIRequest(req, res) {

    try {
        const {
            task = "chat",
            message,
            history = []
        } = req.body ?? {};

        if (
            typeof message !== "string" ||
            !message.trim() ||
            message.length > 12000
        ) {
            return res.status(400).json({
                success: false,
                error: "Enter 1 to 12000 characters."
            });
        }

        if (
            typeof task !== "string" ||
            !Object.hasOwn(prompts, task)
        ) {
            return res.status(400).json({
                success: false,
                error: "Invalid AI task."
            });
        }

        if (
            !Array.isArray(history) ||
            history.length > 20 ||
            history.some(item =>
                !item ||
                !["user", "assistant"].includes(item.role) ||
                typeof item.content !== "string" ||
                item.content.length > 12000
            )
        ) {
            return res.status(400).json({
                success: false,
                error: "Invalid conversation history."
            });
        }

        if (task === "article") {
            try {
                const url = new URL(message.trim());

                if (!["https:", "http:"].includes(
                    url.protocol
                )) {
                    throw new Error("Invalid protocol");
                }
            } catch {
                return res.status(400).json({
                    success: false,
                    error: "Enter a valid article URL."
                });
            }
        }

        const result = await generateAIResponse(
            task,
            message.trim(),
            task === "chat" ? history : []
        );

        return res.json({
            success: true,
            ...result
        });

    } catch (error) {

        if (error.expose) {
            return res.status(error.status).json({
                success: false,
                error: error.message
            });
        }

        if (error instanceof Anthropic.AuthenticationError) {
            console.error("Invalid ANTHROPIC_API_KEY");
            return res.status(500).json({
                success: false,
                error: "Invalid Claude API key. Check backend/.env."
            });
        }

        if (error instanceof Anthropic.RateLimitError) {
            return res.status(429).json({
                success: false,
                error: "API limit reached. Check usage and billing."
            });
        }

        if (error instanceof Anthropic.APIError) {
            console.error(`Claude API error ${error.status}:`, error.message);
        } else {
            console.error("AI request failed:", error);
        }

        return res.status(500).json({
            success: false,
            error: "Unable to generate an AI response."
        });
    }
}
