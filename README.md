# HRFlow AI Assistant

An AI-powered full-stack application built with
Vue 3, TypeScript, Node.js, Express and Claude (Anthropic).

> **Free to run.** Out of the box this app never calls a paid API. It starts in mock mode, and you can switch to free local AI with Ollama.
> The paid Claude API is used only if **you** add an API key **and** set `AI_PROVIDER=claude`.
> See [Cost and billing](#cost-and-billing).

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
- REST API integration
- Secure backend API key management
- Input validation and rate limiting
- Token usage monitoring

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

<p align="center">
  <img src="docs/screenshots/10-mobile.png" alt="Mobile view" width="320">
  <br><em>Mobile view</em>
</p>

## Technology Stack

Frontend: Vue 3, TypeScript, Vite, Axios, CSS

Backend: Node.js, Express, Anthropic SDK (`@anthropic-ai/sdk`), Ollama REST API, dotenv, helmet, cors, express-rate-limit

## Project Structure

```
hrflow-ai-vue-claude/
├── frontend/
│   ├── src/
│   │   ├── assets/main.css
│   │   ├── components/
│   │   │   ├── AppHeader.vue
│   │   │   ├── FeatureSelector.vue
│   │   │   ├── PromptInput.vue
│   │   │   └── AIResponse.vue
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
│   │   ├── controllers/ai.controller.js
│   │   ├── routes/ai.routes.js
│   │   ├── services/ai.service.js     # picks the provider
│   │   ├── services/mock.service.js   # sample answers
│   │   ├── services/ollama.service.js # free local model
│   │   ├── services/claude.service.js # Claude API call
│   │   ├── prompts/ai.prompts.js
│   │   └── server.js
│   ├── .env.example
│   └── package.json
├── .vscode/
├── .gitignore
├── package.json                       # runs both servers with one command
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

```bash
curl -X POST http://localhost:3000/api/ai \
  -H "Content-Type: application/json" \
  -d '{"task": "chat", "message": "What is Vue.js?"}'
```

Tasks: `chat`, `generate`, `summarize`, `rewrite`, `translate`, `keywords`, `article`.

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

## Architecture

```
Vue frontend (:5173)
    -> Vite proxy /api
    -> Express REST API (:3000)
    -> AI provider: mock service, Ollama (local) or Claude Messages API
```

## Security

API credentials are stored on the backend only.
The application uses request validation,
rate limiting, helmet security headers and environment variables.

This project is intended for local learning
and portfolio demonstration.
