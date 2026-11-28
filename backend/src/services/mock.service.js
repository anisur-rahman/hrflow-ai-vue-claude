// Sample answers used when AI_PROVIDER=mock, so the whole app can be built
// and tested without calling Claude or spending money.

// Delays make the mock feel like a real model; tests set them lower.
const MOCK_DELAY_MS = Number(process.env.MOCK_DELAY_MS ?? 600);
const MOCK_WORD_DELAY_MS = Number(process.env.MOCK_WORD_DELAY_MS ?? 40);

function articleKeywords(link) {
    const url = new URL(link);
    const host = url.hostname.replace(/^www\./, "").split(".")[0];
    const words = url.pathname
        .split(/[^a-zA-Z0-9]+/)
        .filter(word => word.length > 2 && !["html", "htm", "php"].includes(word))
        .map(word => word.toLowerCase());

    return [...new Set([host, ...words])].slice(0, 5);
}

const answers = {
    chat: message =>
        `This is a mock answer to: "${message}"\n\n` +
        "Set AI_PROVIDER=ollama in backend/.env for free real answers from a local model.",

    generate: message =>
        `Mock content for: "${message}"\n\n` +
        "Welcome to the team!\n\n" +
        "We are delighted to have you join us. We look forward to working with you " +
        "and supporting your professional growth.",

    summarize: message =>
        `Mock summary (${message.split(/\s+/).length} words in):\n\n` +
        `- ${message.split(/[.!?]/)[0].trim()}.`,

    rewrite: message =>
        message.charAt(0).toUpperCase() + message.slice(1).replace(/\bi\b/g, "I") +
        (/[.!?]$/.test(message) ? "" : ".") +
        "\n\n(Mock rewrite: only capitalisation was fixed.)",

    translate: message =>
        `Mock translation of: "${message}"\n\n(Real translations need AI_PROVIDER=ollama or claude.)`,

    keywords: message =>
        [...new Set(message.toLowerCase().match(/[a-z]{6,}/g) ?? [])].slice(0, 5).join("\n") ||
        "no-keywords-found",

    article: message =>
        `Mock article tags for ${message}\n\n` + articleKeywords(message).join("\n"),

    // The message holds the retrieved sources (see buildDocsMessage); show the best one.
    docs: message => {
        const best = message
            .split(/\n\n\[2\] |\n\nQuestion: /)[0]
            .split("\n")
            .slice(3)
            .join("\n")
            .trim();

        return `Mock answer (no AI). The most relevant passage is [1]:\n\n${best}`;
    }
};

export async function listMockModels() {
    return {
        defaultModel: "mock",
        models: [{ id: "mock", label: "Mock (sample answers)" }]
    };
}

export async function getMockResponse(task, message) {
    await new Promise(resolve => setTimeout(resolve, MOCK_DELAY_MS));

    return {
        answer: answers[task](message),
        model: "mock (no Claude call)",
        usage: { input_tokens: 0, output_tokens: 0, total_tokens: 0 }
    };
}

// Sends the sample answer word by word so streaming can be tested for free.
export async function* streamMockResponse(
    task, message, history = [], signal
) {
    const { answer, model, usage } = await getMockResponse(task, message);

    for (const word of answer.match(/\s*\S+/g) ?? []) {
        if (signal?.aborted) return;

        await new Promise(resolve => setTimeout(resolve, MOCK_WORD_DELAY_MS));
        yield { type: "delta", text: word };
    }

    yield { type: "done", model, usage };
}
