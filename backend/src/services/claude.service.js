import anthropic from "../config/anthropic.js";
import { prompts } from "../prompts/ai.prompts.js";

export async function getClaudeResponse(
    task, message, history = []
) {

    const messages = [
        ...history,
        {
            role: "user",
            content: message
        }
    ];

    const options = {
        model: process.env.CLAUDE_MODEL
            || "claude-opus-5-5",

        system: prompts[task],

        messages,

        max_tokens: 16000,

        // These are simple tasks, so low effort keeps responses fast and cheap.
        output_config: { effort: "low" },

        // If the model declines a request, retry it on Anthropic's recommended fallback model.
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default"
    };

    if (task === "article") {
        // web_fetch runs on Anthropic's servers and lets Claude read the URL.
        options.tools = [
            { type: "web_fetch_20260209", name: "web_fetch", max_uses: 2 }
        ];
    }

    let response = await anthropic.beta.messages.create(options);

    // A long server-tool turn can pause; send it back so Claude can finish.
    for (let i = 0; i < 3 && response.stop_reason === "pause_turn"; i++) {
        messages.push({ role: "assistant", content: response.content });
        response = await anthropic.beta.messages.create(options);
    }

    if (response.stop_reason === "refusal") {
        const error = new Error("Claude declined this request.");
        error.status = 422;
        error.expose = true;
        throw error;
    }

    const answer = response.content
        .filter(block => block.type === "text")
        .map(block => block.text)
        .join("")
        .trim();

    return {
        answer: answer || "No text response was returned.",

        model: response.model,

        usage: {
            input_tokens: response.usage.input_tokens,
            output_tokens: response.usage.output_tokens,
            total_tokens: response.usage.input_tokens + response.usage.output_tokens
        }
    };
}
