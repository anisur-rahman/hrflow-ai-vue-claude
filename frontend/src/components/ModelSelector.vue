<script setup lang="ts">

import { computed } from "vue";

import type { AIProvider, ModelOption } from "../types/ai";

const selected = defineModel<string>({
    required: true
});

const props = defineProps<{
    provider: AIProvider | null;
    models: ModelOption[];
    disabled: boolean;
    error: string;
}>();

const providerNames: Record<AIProvider, string> = {
    mock: "Mock · free",
    ollama: "Ollama · local, free",
    claude: "Claude API · paid"
};

const providerName = computed(
    () => props.provider ? providerNames[props.provider] : "Loading..."
);

</script>

<template>

    <div class="model-bar">

        <span class="provider-badge">
            {{ providerName }}
        </span>

        <label for="model-select">Model</label>

        <select
            id="model-select"
            v-model="selected"
            :disabled="disabled || !models.length"
        >
            <option
                v-for="model in models"
                :key="model.id"
                :value="model.id"
            >
                {{ model.label }}
            </option>
        </select>

        <span
            v-if="error"
            class="model-error"
            role="alert"
        >
            {{ error }}
        </span>

    </div>

</template>
