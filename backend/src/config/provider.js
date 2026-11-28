import "dotenv/config";

// Which AI answers the requests:
//   mock   - sample answers, no AI, $0 (default)
//   ollama - a free local model running on this Mac, $0
//   claude - the Claude API, billed per use (separate from Claude Pro)
const PROVIDERS = ["mock", "ollama", "claude"];

const requested = (process.env.AI_PROVIDER || "mock").trim().toLowerCase();

if (!PROVIDERS.includes(requested)) {
    console.warn(`Unknown AI_PROVIDER "${requested}", using "mock".`);
}

export const AI_PROVIDER = PROVIDERS.includes(requested) ? requested : "mock";
