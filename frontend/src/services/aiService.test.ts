import { describe, it, expect, vi, afterEach } from "vitest";

import { streamAI, AIRequestError } from "./aiService";

// A fetch Response whose body arrives in the given pieces, like a real network stream.
function streamResponse(pieces: string[]): Response {
    const encoder = new TextEncoder();

    const body = new ReadableStream<Uint8Array>({
        start(controller) {
            for (const piece of pieces) controller.enqueue(encoder.encode(piece));
            controller.close();
        }
    });

    return new Response(body, { status: 200, headers: { "Content-Type": "text/event-stream" } });
}

const event = (data: object) => `data: ${JSON.stringify(data)}\n\n`;

const done = { type: "done", model: "mock", usage: { input_tokens: 1, output_tokens: 2, total_tokens: 3 } };

function mockFetch(response: Response) {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response));
}

afterEach(() => {
    vi.unstubAllGlobals();
});

describe("streamAI", () => {

    it("passes each text delta to onDelta and resolves with model and usage", async () => {
        mockFetch(streamResponse([
            event({ type: "delta", text: "Hello" }),
            event({ type: "delta", text: " world" }),
            event(done)
        ]));

        const deltas: string[] = [];
        const meta = await streamAI({ task: "chat", message: "Hi" }, { onDelta: text => deltas.push(text) });

        expect(deltas).toEqual(["Hello", " world"]);
        expect(meta).toEqual({ model: "mock", usage: done.usage });
    });

    it("handles an event split across two network chunks", async () => {
        const full = event({ type: "delta", text: "split" }) + event(done);

        mockFetch(streamResponse([full.slice(0, 17), full.slice(17)]));

        const deltas: string[] = [];
        await streamAI({ task: "chat", message: "Hi" }, { onDelta: text => deltas.push(text) });

        expect(deltas).toEqual(["split"]);
    });

    it("passes sources to onSources before the text", async () => {
        const sources = [{ number: 1, documentId: "leave", title: "Leave Policy", section: "Sick leave", score: 0.9, content: "10 days" }];

        mockFetch(streamResponse([
            event({ type: "sources", sources }),
            event({ type: "delta", text: "Answer [1]" }),
            event(done)
        ]));

        const order: string[] = [];
        let received: unknown = null;

        await streamAI({ task: "docs", message: "Sick days?" }, {
            onDelta: () => order.push("delta"),
            onSources: s => { order.push("sources"); received = s; }
        });

        expect(order).toEqual(["sources", "delta"]);
        expect(received).toEqual(sources);
    });

    it("sends the request as JSON to the stream endpoint", async () => {
        mockFetch(streamResponse([event(done)]));

        await streamAI({ task: "rewrite", message: "i am late", model: "mock" }, { onDelta: () => {} });

        const [url, init] = vi.mocked(fetch).mock.calls[0];
        expect(url).toBe("/api/ai/stream");
        expect(init?.method).toBe("POST");
        expect(JSON.parse(String(init?.body))).toEqual({ task: "rewrite", message: "i am late", model: "mock" });
    });

    it("throws the server's message for an error event", async () => {
        mockFetch(streamResponse([event({ type: "error", error: "Ollama is not running." })]));

        await expect(streamAI({ task: "chat", message: "Hi" }, { onDelta: () => {} }))
            .rejects.toEqual(new AIRequestError("Ollama is not running."));
    });

    it("throws the server's message for a JSON error response", async () => {
        mockFetch(new Response(JSON.stringify({ success: false, error: "Invalid AI task." }), { status: 400 }));

        await expect(streamAI({ task: "chat", message: "Hi" }, { onDelta: () => {} }))
            .rejects.toThrow("Invalid AI task.");
    });

    it("throws if the stream ends without a done event", async () => {
        mockFetch(streamResponse([event({ type: "delta", text: "Partial" })]));

        await expect(streamAI({ task: "chat", message: "Hi" }, { onDelta: () => {} }))
            .rejects.toThrow("The AI response ended unexpectedly.");
    });

    it("reports a connection problem when the server cannot be reached", async () => {
        vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));

        await expect(streamAI({ task: "chat", message: "Hi" }, { onDelta: () => {} }))
            .rejects.toThrow("Unable to connect to the AI server.");
    });
});
