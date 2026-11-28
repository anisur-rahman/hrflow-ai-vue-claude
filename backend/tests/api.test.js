import { describe, it, expect } from "vitest";

import { api, streamEvents } from "./helpers.js";

describe("GET /api/health", () => {
    it("reports the server status and the mock provider", async () => {
        const res = await api().get("/api/health");

        expect(res.status).toBe(200);
        expect(res.body).toEqual({
            status: "OK",
            application: "HRFlow AI Assistant",
            mode: "mock"
        });
    });
});

describe("GET /api/models", () => {
    it("lists the mock model as the default", async () => {
        const res = await api().get("/api/models");

        expect(res.status).toBe(200);
        expect(res.body).toEqual({
            provider: "mock",
            defaultModel: "mock",
            models: [{ id: "mock", label: "Mock (sample answers)" }]
        });
    });
});

describe("POST /api/ai", () => {
    it("returns an answer, model and token usage", async () => {
        const res = await api()
            .post("/api/ai")
            .send({ task: "rewrite", message: "i am late" });

        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.answer).toContain("I am late.");
        expect(res.body.model).toBe("mock (no Claude call)");
        expect(res.body.usage).toEqual({ input_tokens: 0, output_tokens: 0, total_tokens: 0 });
    });

    it("accepts a model from the allowed list", async () => {
        const res = await api()
            .post("/api/ai")
            .send({ task: "chat", message: "Hello", model: "mock" });

        expect(res.status).toBe(200);
    });

    it.each([
        ["an unknown task", { task: "hack", message: "x" }, "Invalid AI task."],
        ["an empty message", { task: "chat", message: "   " }, "Enter 1 to 12000 characters."],
        ["a message over 12000 characters", { task: "chat", message: "a".repeat(12001) }, "Enter 1 to 12000 characters."],
        ["a message that is not text", { task: "chat", message: 42 }, "Enter 1 to 12000 characters."],
        ["invalid history", { task: "chat", message: "Hi", history: [{ role: "system", content: "x" }] }, "Invalid conversation history."],
        ["more than 20 history messages", { task: "chat", message: "Hi", history: Array(21).fill({ role: "user", content: "x" }) }, "Invalid conversation history."],
        ["an article that is not a URL", { task: "article", message: "not a url" }, "Enter a valid article URL."],
        ["an article URL that is not http(s)", { task: "article", message: "ftp://example.com/file" }, "Enter a valid article URL."],
        ["a model that is not allowed", { task: "chat", message: "Hi", model: "gpt-4o" }, "This model is not available."],
        ["a model that is not text", { task: "chat", message: "Hi", model: 123 }, "This model is not available."]
    ])("rejects %s with 400", async (_name, body, error) => {
        const res = await api().post("/api/ai").send(body);

        expect(res.status).toBe(400);
        expect(res.body).toEqual({ success: false, error });
    });

    it("rejects the internal article prompt name as a task", async () => {
        const res = await api()
            .post("/api/ai")
            .send({ task: "articleText", message: "x" });

        expect(res.status).toBe(400);
    });
});

describe("POST /api/ai/stream", () => {
    it("streams text deltas and ends with a done event", async () => {
        const { response, events } = await streamEvents({ task: "chat", message: "Hello there" });

        expect(response.status).toBe(200);
        expect(response.headers["content-type"]).toContain("text/event-stream");

        const deltas = events.filter(event => event.type === "delta");
        expect(deltas.length).toBeGreaterThan(1);

        const last = events.at(-1);
        expect(last.type).toBe("done");
        expect(last.model).toBe("mock (no Claude call)");

        const text = deltas.map(event => event.text).join("");
        expect(text).toContain('This is a mock answer to: "Hello there"');
    });

    it("returns a JSON 400 error before streaming for invalid input", async () => {
        const res = await api()
            .post("/api/ai/stream")
            .send({ task: "nope", message: "x" });

        expect(res.status).toBe(400);
        expect(res.headers["content-type"]).toContain("application/json");
        expect(res.body.error).toBe("Invalid AI task.");
    });

    it("returns a JSON 400 error for a model that is not allowed", async () => {
        const res = await api()
            .post("/api/ai/stream")
            .send({ task: "chat", message: "Hi", model: "llama3.2:latest" });

        expect(res.status).toBe(400);
        expect(res.body.error).toBe("This model is not available.");
    });

    it("sends an error event for HR Docs when the database is down", async () => {
        const { response, events } = await streamEvents({ task: "docs", message: "How long is probation?" });

        expect(response.status).toBe(200);
        expect(events).toEqual([{
            type: "error",
            error: "The document database is not running. Start it with: docker compose up -d"
        }]);
    });
});

describe("/api/documents", () => {
    it("explains how to start the database when it is down", async () => {
        const res = await api().get("/api/documents");

        expect(res.status).toBe(503);
        expect(res.body.error).toContain("docker compose up -d");
    });

    it.each([
        ["a file that is not .md or .txt", { filename: "policy.pdf", content: "text" }],
        ["a file name with a path", { filename: "../secrets.md", content: "text" }],
        ["empty content", { filename: "policy.md", content: "  " }],
        ["content over 200,000 characters", { filename: "policy.md", content: "a".repeat(200001) }]
    ])("rejects an upload with %s before touching the database", async (_name, body) => {
        const res = await api().post("/api/documents").send(body);

        expect(res.status).toBe(400);
        expect(res.body.success).toBe(false);
    });
});
