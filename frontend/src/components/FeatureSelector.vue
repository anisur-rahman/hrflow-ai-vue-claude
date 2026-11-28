<script setup lang="ts">

import type { AITask } from "../types/ai";

const selected = defineModel<AITask>({
    required: true
});

const features: {
    value: AITask;
    label: string;
    icon: string;
}[] = [
    { value: "chat", label: "AI Chat", icon: "💬" },
    { value: "generate", label: "Generate Content", icon: "✍️" },
    { value: "summarize", label: "Summarize", icon: "📄" },
    { value: "rewrite", label: "Rewrite", icon: "📝" },
    { value: "translate", label: "Translate", icon: "🌐" },
    { value: "keywords", label: "Keywords", icon: "🏷️" },
    { value: "article", label: "Article Tags", icon: "🔗" },
    { value: "docs", label: "HR Docs Q&A", icon: "📚" }
];

</script>

<template>

    <nav class="feature-grid">

        <button
            v-for="feature in features"
            :key="feature.value"
            type="button"
            :class="{
                active: selected === feature.value
            }"
            :aria-pressed="selected === feature.value"
            @click="selected = feature.value"
        >
            <span>{{ feature.icon }}</span>
            {{ feature.label }}
        </button>

    </nav>

</template>
