<script setup lang="ts">

import { ref, onMounted } from "vue";

import {
    listDocuments,
    uploadDocument,
    deleteDocument,
    AIRequestError
} from "../services/aiService";

import type { DocumentInfo } from "../types/ai";

defineProps<{
    disabled: boolean;
}>();

const documents = ref<DocumentInfo[]>([]);
const busy = ref(false);
const status = ref("");
const error = ref("");

const fileInput = ref<HTMLInputElement | null>(null);

function messageOf(err: unknown, fallback: string): string {
    return err instanceof AIRequestError ? err.message : fallback;
}

async function refresh() {
    try {
        documents.value = await listDocuments();
        error.value = "";
    } catch (err) {
        error.value = messageOf(err, "Unable to load documents.");
    }
}

async function onFileChosen(event: Event) {

    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = "";

    if (!file) return;

    busy.value = true;
    error.value = "";
    status.value = `Reading and indexing ${file.name}...`;

    try {
        const document = await uploadDocument(file);
        status.value = `Added "${document.title}" (${document.chunks} sections).`;
        await refresh();
    } catch (err) {
        status.value = "";
        error.value = messageOf(err, "Unable to upload the document.");
    } finally {
        busy.value = false;
    }
}

async function remove(document: DocumentInfo) {

    if (!window.confirm(`Remove "${document.title}" from HR Docs?`)) return;

    busy.value = true;
    error.value = "";

    try {
        await deleteDocument(document.id);
        status.value = `Removed "${document.title}".`;
        await refresh();
    } catch (err) {
        error.value = messageOf(err, "Unable to delete the document.");
    } finally {
        busy.value = false;
    }
}

onMounted(refresh);

</script>

<template>

    <section class="documents-panel">

        <div class="documents-header">

            <div>
                <h2>HR Documents</h2>
                <p>Answers come only from these documents, with sources.</p>
            </div>

            <button
                class="secondary-button"
                type="button"
                :disabled="busy || disabled"
                @click="fileInput?.click()"
            >
                Upload .md / .txt
            </button>

            <input
                ref="fileInput"
                type="file"
                accept=".md,.txt,text/markdown,text/plain"
                hidden
                @change="onFileChosen"
            />

        </div>

        <ul
            v-if="documents.length"
            class="document-list"
        >
            <li
                v-for="document in documents"
                :key="document.id"
            >
                <span class="document-title">{{ document.title }}</span>

                <span class="document-meta">
                    {{ document.chunks }} sections ·
                    {{ document.source === "sample" ? "sample" : "uploaded" }}
                </span>

                <button
                    class="link-button"
                    type="button"
                    :disabled="busy || disabled"
                    :aria-label="`Remove ${document.title}`"
                    @click="remove(document)"
                >
                    Remove
                </button>
            </li>
        </ul>

        <p
            v-else-if="!error"
            class="documents-empty"
        >
            No documents yet. Run <code>npm run rag:ingest</code> in <code>backend/</code>
            to load the sample HR documents, or upload your own.
        </p>

        <p
            v-if="status"
            class="documents-status"
            role="status"
        >
            {{ status }}
        </p>

        <p
            v-if="error"
            class="model-error"
            role="alert"
        >
            {{ error }}
        </p>

    </section>

</template>
