<script setup lang="ts">

import { ref } from "vue";

import type { AIResponse, ResponseState } from "../types/ai";

const props = defineProps<{
    result: AIResponse;
    state: ResponseState;
}>();

const copyStatus = ref("");

async function copyResponse() {
    try {
        await navigator.clipboard.writeText(
            props.result.answer
        );

        copyStatus.value = "Copied!";

    } catch {
        copyStatus.value = "Unable to copy";
    }
}

</script>

<template>

    <section class="response-card">

        <div class="response-header">

            <h2>AI Response</h2>

            <button
                class="secondary-button"
                type="button"
                :disabled="state === 'streaming'"
                @click="copyResponse"
            >
                {{ copyStatus || "Copy" }}
            </button>

        </div>

        <div
            :class="['response-text', { streaming: state === 'streaming' }]"
            aria-live="polite"
        >{{ result.answer }}</div>

        <div class="response-meta">

            <span v-if="state === 'streaming'">
                Generating...
            </span>

            <span v-else-if="state === 'stopped'">
                Stopped by user
            </span>

            <template v-else>

                <span>
                    Model: {{ result.model }}
                </span>

                <span v-if="result.usage">
                    Tokens: {{ result.usage.total_tokens }}
                </span>

            </template>

        </div>

    </section>

</template>
