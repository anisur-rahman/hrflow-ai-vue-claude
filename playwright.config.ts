import { defineConfig } from "@playwright/test";

// End-to-end tests start their own backend (port 3100) and frontend (port 5180),
// so they never touch the app you run with `npm run dev`.
//
// By default the backend uses the free mock provider and no database, so results
// are the same on every run. Set E2E_RAG=1 to also run the HR Docs tests against
// the real database (npm run db:up) and Ollama embeddings.
const RAG = process.env.E2E_RAG === "1";

const BACKEND_PORT = 3100;
const FRONTEND_PORT = 5180;

export default defineConfig({
    testDir: "e2e",
    testIgnore: "**/._*",
    timeout: 60_000,
    fullyParallel: false,
    workers: 1,
    reporter: [["list"], ["html", { open: "never" }]],

    use: {
        baseURL: `http://127.0.0.1:${FRONTEND_PORT}`,
        // Uses the installed Google Chrome. Set PW_CHANNEL=chromium to use
        // Playwright's own browser instead (install it with: npx playwright install chromium).
        channel: process.env.PW_CHANNEL || "chrome",
        trace: "retain-on-failure"
    },

    webServer: [
        {
            command: "node src/server.js",
            cwd: "backend",
            url: `http://127.0.0.1:${BACKEND_PORT}/api/health`,
            reuseExistingServer: false,
            env: {
                ...process.env,
                PORT: String(BACKEND_PORT),
                AI_PROVIDER: "mock",
                AI_RATE_LIMIT: "1000",
                DOCUMENTS_RATE_LIMIT: "1000",
                // Without E2E_RAG, point at a closed port to test the "database is down" state.
                ...(RAG ? {} : { DATABASE_URL: "postgresql://hrflow:hrflow@127.0.0.1:1/hrflow" })
            }
        },
        {
            // Tests the production build (served by `vite preview`), which is what users get.
            // It also runs alongside your `npm run dev` server, which Vite allows only once per project.
            command: `npx vite build && npx vite preview --host 127.0.0.1 --port ${FRONTEND_PORT} --strictPort`,
            cwd: "frontend",
            url: `http://127.0.0.1:${FRONTEND_PORT}`,
            reuseExistingServer: false,
            env: {
                ...process.env,
                API_PROXY_TARGET: `http://127.0.0.1:${BACKEND_PORT}`
            }
        }
    ]
});
