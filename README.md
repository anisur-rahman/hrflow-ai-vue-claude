# HRFlow AI Assistant

An AI-powered full-stack application built with
Vue 3, TypeScript, Node.js, Express and Claude (Anthropic).

<p align="center">
  <a href="#features">Features</a> ·
  <a href="#screenshots">Screenshots</a> ·
  <a href="#getting-started">Getting Started</a> ·
  <a href="#hr-docs-qa-rag">HR Docs Q&amp;A</a> ·
  <a href="#testing">Testing</a> ·
  <a href="#api-endpoints">API</a> ·
  <a href="#versions">Versions</a> ·
  <a href="https://github.com/anisur-rahman/hrflow-ai-vue-claude/releases">Releases</a> ·
  <a href="https://github.com/anisur-rahman/hrflow-ai-drupal">Drupal edition</a>
</p>

> **Free to run.** Out of the box this app never calls a paid API. It starts in mock mode, and you can switch to free local AI with Ollama.
> The paid Claude API is used only if **you** add an API key **and** set `AI_PROVIDER=claude`.
> See [Cost and billing](#cost-and-billing).

> **Also built in Drupal:** [HRFlow AI Assistant: Drupal edition](https://github.com/anisur-rahman/hrflow-ai-drupal) rebuilds the HR Docs Q&A inside Drupal 11 with the Drupal AI module. It uses the same fictional HR documents, cites its sources, adds AI tools for HR editors, and runs on local Ollama models only.

## Versions

| Version | What's new |
|---|---|
| [**v1.4 — Automated tests**](https://github.com/anisur-rahman/hrflow-ai-vue-claude/releases/tag/v1.4) (latest) | 66 tests with Vitest, Supertest and Playwright |
| [v1.3 — HR Docs Q&A (RAG)](https://github.com/anisur-rahman/hrflow-ai-vue-claude/releases/tag/v1.3) | Answers from HR documents with cited sources (PostgreSQL + pgvector) |
| [v1.2 — Model selection](https://github.com/anisur-rahman/hrflow-ai-vue-claude/releases/tag/v1.2) | Choose from server-approved AI models |
| [v1.1 — Streaming](https://github.com/anisur-rahman/hrflow-ai-vue-claude/releases/tag/v1.1) | Answers appear word by word, with a Stop button |
| [v1.0](https://github.com/anisur-rahman/hrflow-ai-vue-claude/releases/tag/v1.0) | First release: 7 AI features, mock / Ollama / Claude providers |

## Features

- AI chatbot with session conversation history
- AI-powered content generation
- Text summarization
- Grammar correction and rewriting
- Multilingual translation (including Bengali)
- Keyword extraction
- Article keyword generation from a URL
- Three AI providers: mock ($0), Ollama local model ($0), Claude API (paid)
- Streaming responses: text appears as it is generated, with a Stop button
- Model selection: choose from the models the server allows (e.g. every model installed in Ollama)
- HR Docs Q&A (RAG): answers questions from HR documents with cited sources, using PostgreSQL + pgvector and local embeddings
- REST API integration
- Secure backend API key management
- Input validation and rate limiting
- Token usage monitoring
- Automated tests: 55 unit/API tests and 11 end-to-end browser tests

## Screenshots

All answers shown are real responses from a local `llama3.2` model running through Ollama (`AI_PROVIDER=ollama`).

![Home](docs/screenshots/01-home.png)

| AI Chat with conversation history | Loading state |
|---|---|
| ![AI Chat](docs/screenshots/02-chat.png) | ![Loading](docs/screenshots/03-loading.png) |

| Generate Content | Summarize |
|---|---|
| ![Generate Content](docs/screenshots/04-generate.png) | ![Summarize](docs/screenshots/05-summarize.png) |

| Rewrite | Translate (Bengali) |
|---|---|
| ![Rewrite](docs/screenshots/06-rewrite.png) | ![Translate](docs/screenshots/07-translate.png) |

| Keywords | Article Tags (from a URL) |
|---|---|
| ![Keywords](docs/screenshots/08-keywords.png) | ![Article Tags](docs/screenshots/09-article-tags.png) |

| Streaming (answer appears as it is written) | Stopped by the user |
|---|---|
| ![Streaming](docs/screenshots/11-streaming.png) | ![Stopped](docs/screenshots/12-stopped.png) |

**Model selection:** the dropdown lists the models installed in Ollama, and each answer shows which model wrote it.

![Model selection](docs/screenshots/13-model-select.png)

**HR Docs Q&A (RAG):** answers come only from the HR documents, with numbered citations and the matching passages.

| Answer with sources | Uploaded document |
|---|---|
| ![HR Docs Q&A](docs/screenshots/14-hr-docs.png) | ![Uploaded document](docs/screenshots/15-hr-docs-upload.png) |

<p align="center">
  <img src="docs/screenshots/10-mobile.png" alt="Mobile view" width="320">
  <br><em>Mobile view</em>
</p>

## Technology Stack

Frontend: Vue 3, TypeScript, Vite, Axios, CSS

Backend: Node.js, Express, Anthropic SDK (`@anthropic-ai/sdk`), Ollama REST API, dotenv, helmet, cors, express-rate-limit

RAG: PostgreSQL 17 + pgvector (Docker), `pg` driver, `nomic-embed-text` embeddings via Ollama

## Project Structure

```
hrflow-ai-vue-claude/
├── frontend/
│   ├── src/
│   │   ├── assets/main.css
│   │   ├── components/
│   │   │   ├── AppHeader.vue
│   │   │   ├── FeatureSelector.vue
│   │   │   ├── ModelSelector.vue
│   │   │   ├── DocumentPanel.vue      # HR document list, upload, delete
│   │   │   ├── PromptInput.vue
│   │   │   └── AIResponse.vue         # answer, sources, model, tokens
│   │   ├── services/aiService.ts
│   │   ├── types/ai.ts
│   │   ├── App.vue
│   │   └── main.ts
│   ├── package.json
│   └── vite.config.ts
├── backend/
│   ├── src/
│   │   ├── config/provider.js         # AI_PROVIDER switch: mock | ollama | claude
│   │   ├── config/anthropic.js        # Claude client
│   │   ├── config/database.js         # PostgreSQL connection pool
│   │   ├── controllers/ai.controller.js
│   │   ├── controllers/documents.controller.js
│   │   ├── routes/ai.routes.js
│   │   ├── routes/documents.routes.js
│   │   ├── services/ai.service.js     # picks the provider, adds document context
│   │   ├── services/mock.service.js   # sample answers
│   │   ├── services/ollama.service.js # free local model
│   │   ├── services/claude.service.js # Claude API call
│   │   ├── services/embedding.service.js # text -> vectors (Ollama)
│   │   ├── services/rag.service.js    # chunking, storage, vector search
│   │   ├── prompts/ai.prompts.js
│   │   └── server.js
│   ├── data/hr-docs/                  # fictional sample HR documents
│   ├── scripts/
│   │   ├── ingest-sample-docs.js      # npm run rag:ingest
│   │   └── eval-retrieval.js          # npm run rag:eval
│   ├── tests/                         # Vitest + Supertest API tests
│   ├── .env.example
│   └── package.json
├── e2e/                               # Playwright end-to-end tests
├── docs/screenshots/
├── .vscode/
├── .gitignore
├── docker-compose.yml                 # PostgreSQL + pgvector
├── playwright.config.ts
├── package.json                       # runs both servers, tests, database
└── README.md
```

## Getting Started

```bash
npm run install:all          # installs root, backend and frontend packages
cp backend/.env.example backend/.env
npm run dev                  # starts backend (:3000) and frontend (:5173)
```

Open the frontend URL that Vite prints (http://localhost:5173, or the next free port).

Or use two terminals, as in the original guide:

```bash
cd backend && npm run dev    # Terminal 1
cd frontend && npm run dev   # Terminal 2
```

### Choosing the AI provider

Set `AI_PROVIDER` in `backend/.env`, then restart the backend (`.env` is read only at startup).

| `AI_PROVIDER` | Answers come from | Cost |
|---|---|---|
| `mock` (default, also used if the line is missing) | Sample text | $0 |
| `ollama` | An open-source model running locally on your Mac | $0 |
| `claude` | Claude API | Billed per use, separate from Claude Pro |

**Ollama (free local AI):**
```bash
brew install ollama
ollama serve                 # keep this running (or: brew services start ollama)
ollama pull llama3.2         # ~2 GB, one-time download
```
Then set `AI_PROVIDER=ollama`. Every chat model you install with `ollama pull` appears in the app's **Model** dropdown
(reload the page after installing one). `OLLAMA_MODEL` sets the default.
For Bengali, larger models such as `qwen2.5:7b` translate far better than small ones like `qwen2.5:1.5b`.
Local models can't open URLs, so for Article Tags the backend downloads the page and sends its text to the model.

**Claude (paid):**
1. Create an API key at https://platform.claude.com/settings/keys and set a monthly spend limit.
   A Claude Pro subscription does **not** cover API usage.
2. In `backend/.env`, set `AI_PROVIDER=claude` and `ANTHROPIC_API_KEY=sk-ant-...`.
3. Optionally change `CLAUDE_MODEL` (the default) and `CLAUDE_MODELS` (the comma-separated list users may pick from).
   The default is `claude-opus-5-5`, and `claude-haiku-5-5` is the cheapest.
   Claude reads Article Tags URLs itself with the `web_fetch` tool.

## HR Docs Q&A (RAG)

Ask questions about company HR policies and get answers **only from the HR documents**, with numbered citations.
The project includes six fictional sample documents for "HRFlow Demo Ltd" (leave, remote work, benefits,
expenses, onboarding, performance reviews) in `backend/data/hr-docs/`. You can upload your own `.md` or `.txt` files in the app.

### Setup (free, runs locally)

Requires [Docker](https://www.docker.com/products/docker-desktop/) and Ollama.

```bash
npm run db:up                  # start PostgreSQL + pgvector (docker compose up -d)
ollama pull nomic-embed-text   # embedding model, ~270 MB, one-time
npm run rag:ingest             # load the sample HR documents (safe to run again)
```

Then choose **HR Docs Q&A** in the app. `npm run db:down` stops the database; your documents are kept in a Docker volume.

### How it works

1. **Chunking:** each document is split along its Markdown headings, so every chunk is one coherent section
   (long sections are split by paragraph with a small overlap).
2. **Embedding:** each chunk, together with its document title and section name, is turned into a 768-number vector
   by `nomic-embed-text`, running in Ollama.
3. **Storage:** chunks and vectors go into PostgreSQL with the pgvector extension, with an HNSW index for fast search.
4. **Retrieval:** a question is embedded the same way, and the 4 most similar sections are found by cosine similarity.
5. **Generation:** the sections are numbered and given to the AI model with instructions to answer only from them,
   cite them like `[1]`, and say so when the documents do not cover the question. The app shows the sources and their match scores.

Document text is treated as reference material, not as instructions, and Ollama runs document answers at a low temperature (0.1)
so facts are repeated consistently. Retrieval is the same for every provider: Ollama writes a real answer,
mock mode shows the best-matching passage without AI, and Claude mode uses the same flow (not yet tested with a real API key).

### Evaluation

`npm run rag:eval` checks retrieval with 14 realistic employee questions phrased differently from the documents
(for example "maternity leave" for *Parental leave*, "gym membership" for *Wellbeing allowance*):

| Metric | Result |
|---|---|
| hit@1 (right section ranked first) | 14 / 14 |
| hit@4 (right section among the 4 sent to the model) | 14 / 14 |

The questions were written together with the sample documents, so this is a regression check, not an independent benchmark.

### Known limitation: small local models

Retrieval finds the right section, but a small model can still reason wrongly about it. With `llama3.2` (3B),
"Who approves a 1,200 dollar expense?" retrieves the correct *Approval limits* section, yet the model answers
"Finance Director" instead of "department head" (USD 1,200 is in the USD 500–2,000 band).
Larger models handle this kind of comparison much better; always check important answers against the cited source.

## Cost and billing

This project is set up so you **cannot be charged by accident**.

| Setting in `backend/.env` | Default after cloning | What it means |
|---|---|---|
| `AI_PROVIDER` | `mock` | Sample answers, no AI, $0. Change to `ollama` for free local AI. |
| `ANTHROPIC_API_KEY` | Empty | Without a key the app cannot reach the Claude API, so billing is impossible. |
| Claude mode | Off | With `AI_PROVIDER=claude` and no key, the backend refuses to start. |

The paid Claude API is used **only if you change two things yourself**:

1. Add an API key to `ANTHROPIC_API_KEY`, **and**
2. Set `AI_PROVIDER=claude`.

Until you do both, using the app costs nothing.

Notes:
- A missing or misspelled `AI_PROVIDER` falls back to `mock`, never to Claude.
- Claude API usage is billed per request through the [Claude Console](https://platform.claude.com),
  **separately** from Claude Pro or other Claude subscriptions.
  If you enable it, set a monthly spend limit in the Console first.
- `backend/.env` is listed in `.gitignore`, so your key is never committed to Git.

## API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Server status and provider (`mock`, `ollama` or `claude`) |
| GET | `/api/models` | The provider, the default model and the models users may choose |
| POST | `/api/ai` | Generate an AI response (complete answer as JSON) |
| POST | `/api/ai/stream` | Stream an AI response as Server-Sent Events (used by the app) |
| GET | `/api/documents` | List the documents available for HR Docs Q&A |
| POST | `/api/documents` | Add or replace a document: `{"filename": "policy.md", "content": "..."}` (.md or .txt) |
| DELETE | `/api/documents/:id` | Remove a document and its chunks |

```bash
curl -X POST http://localhost:3000/api/ai \
  -H "Content-Type: application/json" \
  -d '{"task": "chat", "message": "What is Vue.js?"}'
```

Tasks: `chat`, `generate`, `summarize`, `rewrite`, `translate`, `keywords`, `article`, `docs`.

For `docs`, the stream first sends `{"type":"sources","sources":[...]}` with the retrieved document sections,
and `POST /api/ai` includes the same `sources` array in its JSON response.

### Choosing a model

Both AI endpoints accept an optional `"model"` field (for example `"model": "qwen2.5:1.5b"`).
It must be one of the models listed by `GET /api/models`; anything else returns `400 This model is not available.`
Without it, the default model is used.

### Streaming

`POST /api/ai/stream` takes the same JSON body and sends the answer piece by piece:

```bash
curl -N -X POST http://localhost:3000/api/ai/stream \
  -H "Content-Type: application/json" \
  -d '{"task": "chat", "message": "What is Vue.js?"}'
```

```
data: {"type":"delta","text":"Vue.js"}
data: {"type":"delta","text":" is a"}
...
data: {"type":"done","model":"llama3.2 (local, Ollama)","usage":{"input_tokens":49,"output_tokens":63,"total_tokens":112}}
```

If something fails mid-way, the stream sends `{"type":"error","error":"..."}`.
Closing the connection (the Stop button) also cancels the request to the AI provider.

## Testing

All tests use the free mock provider, so they need no API key and never cost money.

```bash
npm test               # backend + frontend unit and API tests (Vitest), ~2 seconds
npm run test:e2e       # end-to-end browser tests (Playwright)
```

| Suite | Tool | What it covers |
|---|---|---|
| Backend (`backend/tests/`) | Vitest + Supertest | 31 tests: every endpoint, input validation, allowed models, the streaming event format, error messages when the database is down, document chunking |
| Frontend (`frontend/src/**/*.test.ts`) | Vitest + Vue Test Utils | 24 tests: the streaming reader (including events split across network chunks), Stop button, sources, model selector, HTML escaping of AI output |
| End-to-end (`e2e/`) | Playwright | 8 tests in a real browser: streaming chat, Stop, switching features mid-answer, validation errors, phone layout |

The end-to-end tests build the frontend and start their own servers on ports 3100 and 5180, so they do not touch the app
you run with `npm run dev`. They use your installed Google Chrome; set `PW_CHANNEL=chromium` to use Playwright's own browser
(install it with `npx playwright install chromium`).

**HR Docs end-to-end tests** need the database and Ollama, so they only run when you ask for them:

```bash
npm run db:up && npm run rag:ingest
E2E_RAG=1 npm run test:e2e     # adds 3 tests: sample documents, cited answer, upload and delete
npm run rag:eval               # retrieval quality (see HR Docs Q&A above)
```

## Architecture

```
Vue frontend (:5173)
    -> Vite proxy /api
    -> Express REST API (:3000)
    -> AI provider: mock service, Ollama (local) or Claude Messages API

HR Docs Q&A:
    question -> embedding (Ollama, nomic-embed-text)
             -> vector search (PostgreSQL + pgvector, :5433)
             -> top 4 sections + question -> AI provider -> answer with [n] citations
```

## Security

API credentials are stored on the backend only.
The application uses request validation,
rate limiting, helmet security headers and environment variables.

This project is intended for local learning
and portfolio demonstration.
