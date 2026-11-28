import Anthropic from "@anthropic-ai/sdk";

import { AI_PROVIDER } from "./provider.js";

if (AI_PROVIDER === "claude" && !process.env.ANTHROPIC_API_KEY) {
    throw new Error(
        "ANTHROPIC_API_KEY is missing. Add it to backend/.env or set AI_PROVIDER=mock or ollama."
    );
}

// Reads ANTHROPIC_API_KEY from the environment.
const anthropic = new Anthropic({
    timeout: 120000,
    maxRetries: 1
});

export default anthropic;
