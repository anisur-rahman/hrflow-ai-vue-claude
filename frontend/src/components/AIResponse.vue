<script setup lang="ts">

import { ref } from "vue";

import type { AIResponse } from "../types/ai";

const props = defineProps<{
    result: AIResponse;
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
                @click="copyResponse"
            >
                {{ copyStatus || "Copy" }}
            </button>

        </div>

        <div class="response-text">
            {{ result.answer }}
        </div>

        <div class="response-meta">

            <span>
                Model: {{ result.model }}
            </span>

            <span v-if="result.usage">
                Tokens: {{ result.usage.total_tokens }}
            </span>

        </div>

    </section>

</template>
