import anthropic from "../config/anthropic.js";
import { prompts } from "../prompts/ai.prompts.js";

const CLAUDE_MODEL = process.env.CLAUDE_MODEL || "claude-opus-5-5";

// Only these models can be chosen from the app (comma-separated in .env).
const CLAUDE_MODELS = (
    process.env.CLAUDE_MODELS
    || "claude-opus-5-5,claude-sonnet-5-5,claude-haiku-5-5"
)
    .split(",")
    .map(id => id.trim())
    .filter(Boolean);

export async function listClaudeModels() {
    return {
        defaultModel: CLAUDE_MODELS.includes(CLAUDE_MODEL)
            ? CLAUDE_MODEL
            : CLAUDE_MODELS[0] ?? null,
        models: CLAUDE_MODELS.map(id => ({ id, label: id }))
    };
}

function buildOptions(task, message, history, model) {

    const messages = [
        ...history,
        {
            role: "user",
            content: message
        }
    ];

    const options = {
        model,

        system: prompts[task],

        messages,

        max_tokens: 16000,

        // These are simple tasks, so low effort keeps responses fast and cheap.
        output_config: { effort: "low" }
    };

    // If the model declines a request, retry it on Anthropic's recommended fallback model.
    // Haiku models have no server-side fallback, so the setting is left out for them.
    if (!model.startsWith("claude-haiku")) {
        options.betas = ["server-side-fallback-2026-07-01"];
        options.fallbacks = "default";
    }

    if (task === "article") {
        // web_fetch runs on Anthropic's servers and lets Claude read the URL.
        options.tools = [
            { type: "web_fetch_20260209", name: "web_fetch", max_uses: 2 }
        ];
    }

    return options;
}

function refusalError() {
    const error = new Error("Claude declined this request.");
    error.status = 422;
    error.expose = true;
    return error;
}

function usageOf(response) {
    return {
        input_tokens: response.usage.input_tokens,
        output_tokens: response.usage.output_tokens,
        total_tokens: response.usage.input_tokens + response.usage.output_tokens
    };
}

export async function getClaudeResponse(
    task, message, history = [], model = CLAUDE_MODEL
) {

    const options = buildOptions(task, message, history, model);

    let response = await anthropic.beta.messages.create(options);

    // A long server-tool turn can pause; send it back so Claude can finish.
    for (let i = 0; i < 3 && response.stop_reason === "pause_turn"; i++) {
        options.messages.push({ role: "assistant", content: response.content });
        response = await anthropic.beta.messages.create(options);
    }

    if (response.stop_reason === "refusal") {
        throw refusalError();
    }

    const answer = response.content
        .filter(block => block.type === "text")
        .map(block => block.text)
        .join("")
        .trim();

    return {
        answer: answer || "No text response was returned.",

        model: response.model,

        usage: usageOf(response)
    };
}

export async function* streamClaudeResponse(
    task, message, history = [], signal, model = CLAUDE_MODEL
) {

    const options = buildOptions(task, message, history, model);

    let response;

    for (let i = 0; i < 4; i++) {
        const stream = anthropic.beta.messages.stream(options, { signal });

        for await (const event of stream) {
            if (
                event.type === "content_block_delta" &&
                event.delta.type === "text_delta"
            ) {
                yield { type: "delta", text: event.delta.text };
            }
        }

        response = await stream.finalMessage();

        // A long server-tool turn can pause; send it back so Claude can finish.
        if (response.stop_reason !== "pause_turn") break;
        options.messages.push({ role: "assistant", content: response.content });
    }

    if (response.stop_reason === "refusal") {
        throw refusalError();
    }

    yield { type: "done", model: response.model, usage: usageOf(response) };
}
