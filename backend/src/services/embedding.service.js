// Turns text into embedding vectors with a local Ollama model (free).
// API reference: https://github.com/ollama/ollama/blob/main/docs/api.md

const OLLAMA_URL = process.env.OLLAMA_URL || "http://127.0.0.1:11434";

export const EMBEDDING_MODEL = process.env.EMBEDDING_MODEL || "nomic-embed-text";
export const EMBEDDING_DIMENSIONS = Number(process.env.EMBEDDING_DIMENSIONS || 768);

function exposedError(message, status) {
    const error = new Error(message);
    error.status = status;
    error.expose = true;
    return error;
}

// nomic-embed-text is trained with these task prefixes; they improve search quality.
function withPrefix(text, kind) {
    if (!EMBEDDING_MODEL.includes("nomic")) return text;

    return kind === "query"
        ? `search_query: ${text}`
        : `search_document: ${text}`;
}

// kind is "document" for stored chunks and "query" for search questions.
export async function embedTexts(texts, kind) {

    let response;

    try {
        response = await fetch(`${OLLAMA_URL}/api/embed`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                model: EMBEDDING_MODEL,
                input: texts.map(text => withPrefix(text, kind))
            }),
            signal: AbortSignal.timeout(120000)
        });
    } catch {
        throw exposedError(
            "Ollama is not running, so documents cannot be searched. Start it with: ollama serve",
            503
        );
    }

    if (response.status === 404) {
        throw exposedError(
            `Embedding model "${EMBEDDING_MODEL}" is not downloaded. Run: ollama pull ${EMBEDDING_MODEL}`,
            503
        );
    }

    if (!response.ok) {
        throw new Error(`Ollama embedding error ${response.status}: ${await response.text()}`);
    }

    const { embeddings } = await response.json();

    if (embeddings?.[0]?.length !== EMBEDDING_DIMENSIONS) {
        throw new Error(
            `Expected ${EMBEDDING_DIMENSIONS}-dimension embeddings from ${EMBEDDING_MODEL}, ` +
            `got ${embeddings?.[0]?.length}. Set EMBEDDING_DIMENSIONS to match the model.`
        );
    }

    return embeddings;
}
