import { AI_PROVIDER } from "../config/provider.js";
import { getMockResponse } from "./mock.service.js";
import { getOllamaResponse } from "./ollama.service.js";
import { getClaudeResponse } from "./claude.service.js";

const providers = {
    mock: getMockResponse,
    ollama: getOllamaResponse,
    claude: getClaudeResponse
};

export async function generateAIResponse(
    task, message, history = []
) {
    return providers[AI_PROVIDER](task, message, history);
}
