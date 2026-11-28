<script setup lang="ts">

import { ref, computed, watch, onMounted } from "vue";

import AppHeader
    from "./components/AppHeader.vue";

import FeatureSelector
    from "./components/FeatureSelector.vue";

import PromptInput
    from "./components/PromptInput.vue";

import AIResponseView
    from "./components/AIResponse.vue";

import ModelSelector
    from "./components/ModelSelector.vue";

import DocumentPanel
    from "./components/DocumentPanel.vue";

import { streamAI, getModels, AIRequestError } from "./services/aiService";

import type {
    AITask,
    AIResponse,
    Message,
    ModelList,
    ResponseState
} from "./types/ai";

const task = ref<AITask>("chat");

const message = ref("");
const loading = ref(false);
const error = ref("");

const result = ref<AIResponse | null>(null);
const resultState = ref<ResponseState>("done");

const history = ref<Message[]>([]);

// True once the first words of the answer have arrived.
const receiving = ref(false);

// Cancels the request that is currently streaming.
let controller: AbortController | null = null;

// Models the server allows, and the one the user picked.
const modelList = ref<ModelList | null>(null);
const selectedModel = ref("");
const modelError = ref("");

const MODEL_STORAGE_KEY = "hrflow-selected-model";

function readSavedModel(): string {
    try {
        return localStorage.getItem(MODEL_STORAGE_KEY) ?? "";
    } catch {
        return "";
    }
}

async function loadModels() {
    try {
        const list = await getModels();
        const saved = readSavedModel();

        modelList.value = list;
        selectedModel.value = list.models.some(model => model.id === saved)
            ? saved
            : list.defaultModel ?? "";

    } catch (err) {
        modelError.value = err instanceof AIRequestError
            ? err.message
            : "Unable to load AI models.";
    }
}

onMounted(loadModels);

// Remember the choice for the next visit.
watch(selectedModel, model => {
    try {
        localStorage.setItem(MODEL_STORAGE_KEY, model);
    } catch {
        // Storage can be unavailable (e.g. private browsing); the choice still works for this visit.
    }
});

const placeholders: Record<AITask, string> = {

    chat: "Ask AI a question...",

    generate: "Write an employee welcome email...",

    summarize: "Paste the text to summarize...",

    rewrite: "Paste the text to improve...",

    translate: "Translate into Bengali: Hello...",

    keywords: "Paste the article content...",

    article: "https://example.com/article",

    docs: "Ask about the HR policies, e.g. How many leave days can I carry over?"
};

const placeholder = computed(
    () => placeholders[task.value]
);

watch(task, () => {
    // Switching features cancels an answer that is still streaming.
    controller?.abort();
    controller = null;

    result.value = null;
    message.value = "";
    error.value = "";
});

async function submitPrompt() {

    if (!message.value.trim() || loading.value) {
        return;
    }

    const currentTask = task.value;
    const currentMessage = message.value.trim();
    const isChat = currentTask === "chat";

    // Send only earlier turns; the new question goes in `message`.
    const previousTurns = isChat ? history.value.slice(-20) : [];

    const requestController = new AbortController();
    controller = requestController;

    loading.value = true;
    receiving.value = false;
    error.value = "";
    result.value = null;

    // The reply object that the streamed text is written into.
    let reply: { content: string } | null = null;

    if (isChat) {
        history.value.push(
            { role: "user", content: currentMessage },
            { role: "assistant", content: "" }
        );
        reply = history.value[history.value.length - 1];
    } else {
        result.value = { success: true, answer: "", model: "" };
        resultState.value = "streaming";
    }

    const appendText = (text: string) => {
        receiving.value = true;

        if (reply) {
            reply.content += text;
        } else if (result.value) {
            result.value.answer += text;
        }
    };

    // Removes the empty chat bubbles if no answer arrived.
    const removeEmptyReply = () => {
        if (reply && !reply.content) {
            history.value.splice(-2, 2);
        }
    };

    try {

        const meta = await streamAI(
            {
                task: currentTask,
                message: currentMessage,
                history: previousTurns,
                model: selectedModel.value || undefined
            },
            {
                onDelta: appendText,
                onSources: sources => {
                    if (result.value) result.value.sources = sources;
                }
            },
            requestController.signal
        );

        if (result.value) {
            result.value.model = meta.model;
            result.value.usage = meta.usage;
            resultState.value = "done";
        }

        message.value = "";

    } catch (err) {

        if (requestController.signal.aborted) {
            // Stopped by the user or by switching features: keep any partial answer.
            removeEmptyReply();

            if (result.value) {
                resultState.value = "stopped";
            }

        } else {
            removeEmptyReply();

            if (result.value && !result.value.answer) {
                result.value = null;
            } else if (result.value) {
                resultState.value = "stopped";
            }

            error.value = err instanceof AIRequestError
                ? err.message
                : "An unexpected error occurred.";
        }

    } finally {
        if (controller === requestController) {
            controller = null;
        }

        loading.value = false;
    }
}

function stopGenerating() {
    controller?.abort();
}

function clearConversation() {

    if (loading.value) return;

    history.value = [];
    result.value = null;
    message.value = "";
    error.value = "";
}

</script>

<template>

    <AppHeader />

    <main class="container">

        <section class="hero">

            <span class="eyebrow">
                AI-POWERED PRODUCTIVITY
            </span>

            <h2>How can AI help you today?</h2>

            <p>
                Generate, summarize, translate and
                research with artificial intelligence.
            </p>

        </section>

        <FeatureSelector v-model="task" />

        <ModelSelector
            v-model="selectedModel"
            :provider="modelList?.provider ?? null"
            :models="modelList?.models ?? []"
            :disabled="loading"
            :error="modelError"
        />

        <section
            v-if="task === 'chat' && history.length"
            class="conversation"
        >

            <div
                v-for="(item, index) in history"
                :key="index"
                :class="[
                    'message',
                    item.role,
                    {
                        streaming: loading
                            && item.role === 'assistant'
                            && index === history.length - 1
                    }
                ]"
            >

                <strong>
                    {{ item.role === "user"
                        ? "You"
                        : "HRFlow AI" }}
                </strong>

                <p>{{ item.content }}</p>

            </div>

        </section>

        <DocumentPanel
            v-if="task === 'docs'"
            :disabled="loading"
        />

        <PromptInput
            v-model="message"
            :loading="loading"
            :placeholder="placeholder"
            @submit="submitPrompt"
            @stop="stopGenerating"
        />

        <div
            v-if="loading && !receiving"
            class="loading-box"
            role="status"
        >
            <div class="spinner"></div>
            AI is processing your request...
        </div>

        <p
            v-if="error"
            class="error-box"
            role="alert"
        >
            {{ error }}
        </p>

        <AIResponseView
            v-if="result && task !== 'chat' && (receiving || resultState !== 'streaming')"
            :result="result"
            :state="resultState"
        />

        <div
            v-if="task === 'chat'"
            class="clear-section"
        >
            <button
                class="secondary-button"
                type="button"
                :disabled="loading"
                @click="clearConversation"
            >
                Clear Conversation
            </button>
        </div>

    </main>

    <footer>
        HRFlow AI Assistant | Vue 3 + Claude
    </footer>

</template>
