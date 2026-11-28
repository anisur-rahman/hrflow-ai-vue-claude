<script setup lang="ts">

const message = defineModel<string>({
    required: true
});

defineProps<{
    loading: boolean;
    placeholder: string;
}>();

const emit = defineEmits<{
    submit: [];
    stop: [];
}>();

</script>

<template>

    <form
        class="prompt-form"
        @submit.prevent="emit('submit')"
    >

        <label for="prompt">
            Enter your request
        </label>

        <textarea
            id="prompt"
            v-model="message"
            :placeholder="placeholder"
            :disabled="loading"
            maxlength="12000"
            rows="6"
        ></textarea>

        <div class="form-footer">

            <small>
                {{ message.length }} / 12000
            </small>

            <div class="form-actions">

                <button
                    v-if="loading"
                    class="secondary-button"
                    type="button"
                    @click="emit('stop')"
                >
                    Stop
                </button>

                <button
                    class="primary-button"
                    type="submit"
                    :disabled="loading || !message.trim()"
                >
                    {{ loading
                        ? "Generating..."
                        : "Generate Response" }}
                </button>

            </div>

        </div>

    </form>

</template>
