import { prompts, articleTextPrompt } from "../prompts/ai.prompts.js";

// Ollama runs open-source models locally, so these calls are free.
// API reference: https://github.com/ollama/ollama/blob/main/docs/api.md

const OLLAMA_URL = process.env.OLLAMA_URL || "http://127.0.0.1:11434";
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || "llama3.2";

const MAX_ARTICLE_CHARS = 12000;

function exposedError(message, status) {
    const error = new Error(message);
    error.status = status;
    error.expose = true;
    return error;
}

// Local models have no web tool, so the backend downloads the page
// and passes its visible text to the model instead.
async function fetchArticleText(link) {
    let response;

    try {
        response = await fetch(link, {
            signal: AbortSignal.timeout(15000),
            headers: { "User-Agent": "HRFlow-AI-Assistant/1.0" }
        });
    } catch {
        throw exposedError("Could not download the article. Check the URL.", 422);
    }

    if (!response.ok) {
        throw exposedError(`The article returned HTTP ${response.status}.`, 422);
    }

    const html = await response.text();

    const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.trim() ?? "";

    const text = html
        .replace(/<(script|style|noscript|svg|nav|footer)[\s\S]*?<\/\1>/gi, " ")
        .replace(/<[^>]+>/g, " ")
        .replace(/&nbsp;/g, " ")
        .replace(/&amp;/g, "&")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, MAX_ARTICLE_CHARS);

    return { title, text };
}

async function buildMessages(task, message, history) {

    let system = prompts[task];
    let content = message;

    if (task === "article") {
        const article = await fetchArticleText(message);

        system = articleTextPrompt;
        content =
            `URL: ${message}\n` +
            `Title: ${article.title}\n\n` +
            `Article text:\n${article.text}`;
    }

    return [
        { role: "system", content: system },
        ...history,
        { role: "user", content }
    ];
}

async function callOllama(messages, stream, signal) {

    const signals = [AbortSignal.timeout(140000)];
    if (signal) signals.push(signal);

    let response;

    try {
        response = await fetch(`${OLLAMA_URL}/api/chat`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ model: OLLAMA_MODEL, stream, messages }),
            signal: AbortSignal.any(signals)
        });
    } catch (error) {
        // The browser cancelled the request; nothing to report.
        if (signal?.aborted) throw error;

        throw exposedError(
            "Ollama is not running. Start it with: ollama serve",
            503
        );
    }

    if (response.status === 404) {
        throw exposedError(
            `Model "${OLLAMA_MODEL}" is not downloaded. Run: ollama pull ${OLLAMA_MODEL}`,
            503
        );
    }

    if (!response.ok) {
        throw new Error(`Ollama error ${response.status}: ${await response.text()}`);
    }

    return response;
}

function responseMeta(data) {
    const inputTokens = data.prompt_eval_count ?? 0;
    const outputTokens = data.eval_count ?? 0;

    return {
        model: `${data.model} (local, Ollama)`,

        usage: {
            input_tokens: inputTokens,
            output_tokens: outputTokens,
            total_tokens: inputTokens + outputTokens
        }
    };
}

export async function getOllamaResponse(
    task, message, history = []
) {

    const messages = await buildMessages(task, message, history);
    const response = await callOllama(messages, false);
    const data = await response.json();

    return {
        answer: data.message?.content?.trim() || "No text response was returned.",
        ...responseMeta(data)
    };
}

// Ollama streams newline-delimited JSON: one object per chunk of text,
// and a final object with done: true that carries the token counts.
export async function* streamOllamaResponse(
    task, message, history = [], signal
) {

    const messages = await buildMessages(task, message, history);
    const response = await callOllama(messages, true, signal);

    const decoder = new TextDecoder();
    let buffer = "";

    for await (const chunk of response.body) {
        buffer += decoder.decode(chunk, { stream: true });

        const lines = buffer.split("\n");
        buffer = lines.pop();

        for (const line of lines) {
            if (!line.trim()) continue;

            const data = JSON.parse(line);

            if (data.error) {
                throw new Error(`Ollama error: ${data.error}`);
            }

            if (data.message?.content) {
                yield { type: "delta", text: data.message.content };
            }

            if (data.done) {
                yield { type: "done", ...responseMeta(data) };
            }
        }
    }
}
