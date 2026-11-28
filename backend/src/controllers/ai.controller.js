import Anthropic from "@anthropic-ai/sdk";

import { AI_PROVIDER }
    from "../config/provider.js";

import { generateAIResponse, streamAIResponse, listModels, resolveModel }
    from "../services/ai.service.js";

import { prompts }
    from "../prompts/ai.prompts.js";

// Returns { error } for invalid input, otherwise the cleaned-up request.
function validateRequest(body) {

    const {
        task = "chat",
        message,
        history = []
    } = body ?? {};

    if (
        typeof message !== "string" ||
        !message.trim() ||
        message.length > 12000
    ) {
        return { error: "Enter 1 to 12000 characters." };
    }

    if (
        typeof task !== "string" ||
        !Object.hasOwn(prompts, task)
    ) {
        return { error: "Invalid AI task." };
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
        return { error: "Invalid conversation history." };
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
            return { error: "Enter a valid article URL." };
        }
    }

    return {
        task,
        message: message.trim(),
        history: task === "chat" ? history : []
    };
}

// Maps an error to a status code and a message that is safe to show users.
function toClientError(error) {

    if (error.expose) {
        return { status: error.status, message: error.message };
    }

    if (error instanceof Anthropic.AuthenticationError) {
        console.error("Invalid ANTHROPIC_API_KEY");
        return { status: 500, message: "Invalid Claude API key. Check backend/.env." };
    }

    if (error instanceof Anthropic.RateLimitError) {
        return { status: 429, message: "API limit reached. Check usage and billing." };
    }

    if (error instanceof Anthropic.APIError) {
        console.error(`Claude API error ${error.status}:`, error.message);
    } else {
        console.error("AI request failed:", error);
    }

    return { status: 500, message: "Unable to generate an AI response." };
}

// GET /api/models: the provider and the models users may choose.
export async function handleListModels(req, res) {

    try {
        res.json({
            provider: AI_PROVIDER,
            ...await listModels()
        });
    } catch (error) {
        const { status, message } = toClientError(error);

        res.status(status).json({
            success: false,
            error: message
        });
    }
}

export async function handleAIRequest(req, res) {

    const input = validateRequest(req.body);

    if (input.error) {
        return res.status(400).json({
            success: false,
            error: input.error
        });
    }

    try {
        const model = await resolveModel(req.body?.model);

        const result = await generateAIResponse(
            input.task,
            input.message,
            input.history,
            model
        );

        return res.json({
            success: true,
            ...result
        });

    } catch (error) {
        const { status, message } = toClientError(error);

        return res.status(status).json({
            success: false,
            error: message
        });
    }
}

// Streams the answer as Server-Sent Events:
//   data: {"type":"delta","text":"..."}      one per chunk of text
//   data: {"type":"done","model":...,"usage":...}
//   data: {"type":"error","error":"..."}     if something fails mid-way
export async function handleAIStream(req, res) {

    const input = validateRequest(req.body);

    if (input.error) {
        return res.status(400).json({
            success: false,
            error: input.error
        });
    }

    // Checked before streaming starts, so a bad model gets a normal JSON error.
    let model;

    try {
        model = await resolveModel(req.body?.model);
    } catch (error) {
        const { status, message } = toClientError(error);

        return res.status(status).json({
            success: false,
            error: message
        });
    }

    res.status(200).set({
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache, no-transform",
        "Connection": "keep-alive",
        "X-Accel-Buffering": "no"
    });
    res.flushHeaders();

    // If the browser disconnects (e.g. the user clicks Stop), cancel the AI request.
    const controller = new AbortController();

    res.on("close", () => {
        if (!res.writableEnded) controller.abort();
    });

    const send = event => res.write(`data: ${JSON.stringify(event)}\n\n`);

    try {
        for await (const event of streamAIResponse(
            input.task,
            input.message,
            input.history,
            controller.signal,
            model
        )) {
            if (controller.signal.aborted) break;
            send(event);
        }
    } catch (error) {
        if (!controller.signal.aborted) {
            send({ type: "error", error: toClientError(error).message });
        }
    }

    res.end();
}
