import { AI_PROVIDER } from "../config/provider.js";
import { listMockModels, getMockResponse, streamMockResponse } from "./mock.service.js";
import { listOllamaModels, getOllamaResponse, streamOllamaResponse } from "./ollama.service.js";
import { listClaudeModels, getClaudeResponse, streamClaudeResponse } from "./claude.service.js";
import { searchDocuments, buildDocsMessage } from "./rag.service.js";

const providers = {
    mock: { list: listMockModels, generate: getMockResponse, stream: streamMockResponse },
    ollama: { list: listOllamaModels, generate: getOllamaResponse, stream: streamOllamaResponse },
    claude: { list: listClaudeModels, generate: getClaudeResponse, stream: streamClaudeResponse }
};

function exposedError(message, status) {
    const error = new Error(message);
    error.status = status;
    error.expose = true;
    return error;
}

// The models users may choose: { defaultModel, models: [{ id, label }] }.
export function listModels() {
    return providers[AI_PROVIDER].list();
}

// Returns the model to use for a request. Only models on the server's
// list are accepted; an empty value means the default model.
export async function resolveModel(requested) {

    const { defaultModel, models } = await listModels();

    if (requested === undefined || requested === null || requested === "") {
        if (!defaultModel) {
            throw exposedError(
                "No AI models are available. For Ollama, run: ollama pull llama3.2",
                503
            );
        }

        return defaultModel;
    }

    if (
        typeof requested !== "string" ||
        !models.some(model => model.id === requested)
    ) {
        throw exposedError("This model is not available.", 400);
    }

    return requested;
}

// For the "docs" task, finds the most relevant HR document sections
// and puts them in front of the question.
async function withDocuments(task, message) {
    if (task !== "docs") return { message, sources: null };

    const sources = await searchDocuments(message);
    return { message: buildDocsMessage(message, sources), sources };
}

export async function generateAIResponse(
    task, message, history = [], model
) {
    const prepared = await withDocuments(task, message);

    const result = await providers[AI_PROVIDER].generate(
        task, prepared.message, history, model
    );

    return prepared.sources ? { ...result, sources: prepared.sources } : result;
}

// Yields { type: "delta", text } events, then one { type: "done", model, usage }.
// For the "docs" task, a { type: "sources", sources } event comes first.
export async function* streamAIResponse(
    task, message, history = [], signal, model
) {
    const prepared = await withDocuments(task, message);

    if (prepared.sources) {
        yield { type: "sources", sources: prepared.sources };
    }

    yield* providers[AI_PROVIDER].stream(task, prepared.message, history, signal, model);
}
