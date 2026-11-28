<script setup lang="ts">

import { ref, computed, watch } from "vue";
import axios from "axios";

import AppHeader
    from "./components/AppHeader.vue";

import FeatureSelector
    from "./components/FeatureSelector.vue";

import PromptInput
    from "./components/PromptInput.vue";

import AIResponseView
    from "./components/AIResponse.vue";

import { askAI } from "./services/aiService";

import type {
    AITask,
    AIResponse,
    Message
} from "./types/ai";

const task = ref<AITask>("chat");

const message = ref("");
const loading = ref(false);
const error = ref("");

const result = ref<AIResponse | null>(null);

const history = ref<Message[]>([]);

const placeholders: Record<AITask, string> = {

    chat: "Ask AI a question...",

    generate: "Write an employee welcome email...",

    summarize: "Paste the text to summarize...",

    rewrite: "Paste the text to improve...",

    translate: "Translate into Bengali: Hello...",

    keywords: "Paste the article content...",

    article: "https://example.com/article"
};

const placeholder = computed(
    () => placeholders[task.value]
);

watch(task, () => {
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

    loading.value = true;
    error.value = "";
    result.value = null;

    try {

        const response = await askAI({

            task: currentTask,

            message: currentMessage,

            history: currentTask === "chat"
                ? history.value.slice(-20)
                : []
        });

        if (currentTask === "chat") {

            history.value.push({
                role: "user",
                content: currentMessage
            });

            history.value.push({
                role: "assistant",
                content: response.answer
            });
        }

        if (task.value === currentTask) {
            result.value = response;
            message.value = "";
        }

    } catch (err) {

        if (axios.isAxiosError(err)) {

            error.value =
                err.response?.data?.error
                || "Unable to connect to the AI server.";

        } else {
            error.value = "An unexpected error occurred.";
        }

    } finally {
        loading.value = false;
    }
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

        <section
            v-if="task === 'chat' && history.length"
            class="conversation"
        >

            <div
                v-for="(item, index) in history"
                :key="index"
                :class="['message', item.role]"
            >

                <strong>
                    {{ item.role === "user"
                        ? "You"
                        : "HRFlow AI" }}
                </strong>

                <p>{{ item.content }}</p>

            </div>

        </section>

        <PromptInput
            v-model="message"
            :loading="loading"
            :placeholder="placeholder"
            @submit="submitPrompt"
        />

        <div
            v-if="loading"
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
            v-if="result && task !== 'chat'"
            :result="result"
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
