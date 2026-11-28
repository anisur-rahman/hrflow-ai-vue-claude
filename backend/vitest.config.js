import { defineConfig } from "vitest/config";

// Tests always use the free mock provider, so they need no AI model,
// no API key and no database, and never cost money.
export default defineConfig({
    test: {
        include: ["tests/**/*.test.js"],
        // macOS writes "._" metadata files on external drives; they are not tests.
        exclude: ["**/node_modules/**", "**/._*"],
        env: {
            AI_PROVIDER: "mock",
            MOCK_DELAY_MS: "0",
            MOCK_WORD_DELAY_MS: "0",
            AI_RATE_LIMIT: "1000",
            DOCUMENTS_RATE_LIMIT: "1000",
            // Nothing listens on port 1, so tests see the "database is down" behavior.
            DATABASE_URL: "postgresql://hrflow:hrflow@127.0.0.1:1/hrflow",
            ANTHROPIC_API_KEY: ""
        }
    }
});
