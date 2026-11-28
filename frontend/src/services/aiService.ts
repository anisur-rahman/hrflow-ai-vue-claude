import axios from "axios";

import type {
    AIRequest,
    AIResponse,
    ModelList,
    StreamEvent,
    TokenUsage
} from "../types/ai";

export async function askAI(
    request: AIRequest
): Promise<AIResponse> {

    const response = await axios.post<AIResponse>(
        "/api/ai",
        request,
        {
            timeout: 150000
        }
    );

    return response.data;
}

// An error whose message is safe to show to the user.
export class AIRequestError extends Error {}

// Calls the streaming endpoint and passes each chunk of text to onDelta.
// Resolves with the model and token usage once the answer is complete.
// Axios cannot read a response progressively in the browser, so this uses fetch.
export async function streamAI(
    request: AIRequest,
    onDelta: (text: string) => void,
    signal?: AbortSignal
): Promise<{ model: string; usage: TokenUsage }> {

    let response: Response;

    try {
        response = await fetch("/api/ai/stream", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(request),
            signal
        });
    } catch (err) {
        if (signal?.aborted) throw err;
        throw new AIRequestError("Unable to connect to the AI server.");
    }

    if (!response.ok || !response.body) {
        const data = await response.json().catch(() => null);
        throw new AIRequestError(
            data?.error || "Unable to connect to the AI server."
        );
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });

        // Server-Sent Events are separated by a blank line.
        const events = buffer.split("\n\n");
        buffer = events.pop() ?? "";

        for (const raw of events) {
            if (!raw.startsWith("data: ")) continue;

            const event = JSON.parse(raw.slice(6)) as StreamEvent;

            if (event.type === "delta") {
                onDelta(event.text);
            } else if (event.type === "done") {
                return { model: event.model, usage: event.usage };
            } else {
                throw new AIRequestError(event.error);
            }
        }
    }

    throw new AIRequestError("The AI response ended unexpectedly.");
}

// Loads the AI provider and the models the server allows.
export async function getModels(): Promise<ModelList> {

    let response: Response;

    try {
        response = await fetch("/api/models");
    } catch {
        throw new AIRequestError("Unable to connect to the AI server.");
    }

    const data = await response.json().catch(() => null);

    if (!response.ok || !data) {
        throw new AIRequestError(data?.error || "Unable to load AI models.");
    }

    return data as ModelList;
}
