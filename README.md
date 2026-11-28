# HRFlow AI Assistant

An AI-powered full-stack application built with
Vue 3, TypeScript, Node.js, Express and Claude (Anthropic).

Based on the watch-learn tutorial
["Using AI In Your Frontend App feat. OpenAI and NextJS"](https://watch-learn.com/ai/using-ai-in-your-frontend-app-feat-open-ai-and-next-js/),
rebuilt with Vue and the Claude API.

## Features

- AI chatbot with session conversation history
- AI-powered content generation
- Text summarization
- Grammar correction and rewriting
- Multilingual translation (including Bengali)
- Keyword extraction
- Article keyword generation from a URL
- Three AI providers: mock ($0), Ollama local model ($0), Claude API (paid)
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
Then set `AI_PROVIDER=ollama`. Change `OLLAMA_MODEL` to try other models (for example `qwen2.5:7b` for better Bengali).
Local models can't open URLs, so for Article Tags the backend downloads the page and sends its text to the model.

**Claude (paid):**
1. Create an API key at https://platform.claude.com/settings/keys and set a monthly spend limit.
   A Claude Pro subscription does **not** cover API usage.
2. In `backend/.env`, set `AI_PROVIDER=claude` and `ANTHROPIC_API_KEY=sk-ant-...`.
3. Optionally change `CLAUDE_MODEL`. The default is `claude-opus-5-5`, and `claude-haiku-5-5` is the cheapest.
   Claude reads Article Tags URLs itself with the `web_fetch` tool.

## API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Server status and provider (`mock`, `ollama` or `claude`) |
| POST | `/api/ai` | Generate an AI response |

```bash
curl -X POST http://localhost:3000/api/ai \
  -H "Content-Type: application/json" \
  -d '{"task": "chat", "message": "What is Vue.js?"}'
```

Tasks: `chat`, `generate`, `summarize`, `rewrite`, `translate`, `keywords`, `article`.

## Architecture

```
Vue frontend (:5173)
    -> Vite proxy /api
    -> Express REST API (:3000)
    -> AI provider: mock service, Ollama (local) or Claude Messages API
```

## OpenAI guide → Claude mapping

| OpenAI version | This project |
|---|---|
| `npm install openai` | `npm install @anthropic-ai/sdk` |
| `OPENAI_API_KEY`, `OPENAI_MODEL` | `ANTHROPIC_API_KEY`, `CLAUDE_MODEL` |
| `config/openai.js` | `config/anthropic.js` |
| `openai.responses.create()` | `anthropic.beta.messages.create()` |
| `instructions` | `system` |
| `input` | `messages` |
| `max_output_tokens` | `max_tokens` |
| `response.output_text` | text blocks joined from `response.content` |
| `web_search` tool | `web_fetch_20260209` tool (reads the exact URL) |

## Security

API credentials are stored on the backend only.
The application uses request validation,
rate limiting, helmet security headers and environment variables.

This project is intended for local learning
and portfolio demonstration.
