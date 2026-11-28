import { AI_PROVIDER } from "../config/provider.js";
import { getMockResponse, streamMockResponse } from "./mock.service.js";
import { getOllamaResponse, streamOllamaResponse } from "./ollama.service.js";
import { getClaudeResponse, streamClaudeResponse } from "./claude.service.js";

const providers = {
    mock: { generate: getMockResponse, stream: streamMockResponse },
    ollama: { generate: getOllamaResponse, stream: streamOllamaResponse },
    claude: { generate: getClaudeResponse, stream: streamClaudeResponse }
};

export async function generateAIResponse(
    task, message, history = []
) {
    return providers[AI_PROVIDER].generate(task, message, history);
}

// Yields { type: "delta", text } events, then one { type: "done", model, usage }.
export function streamAIResponse(
    task, message, history = [], signal
) {
    return providers[AI_PROVIDER].stream(task, message, history, signal);
}
