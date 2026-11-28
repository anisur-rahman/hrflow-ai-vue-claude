export type AITask =
    | "chat"
    | "generate"
    | "summarize"
    | "rewrite"
    | "translate"
    | "keywords"
    | "article"
    | "docs";

export interface Message {
    role: "user" | "assistant";
    content: string;
}

export interface AIRequest {
    task: AITask;
    message: string;
    history?: Message[];
    model?: string;
}

export interface TokenUsage {
    input_tokens: number;
    output_tokens: number;
    total_tokens: number;
}

// An HR document section used to answer a "docs" question.
export interface Source {
    number: number;
    documentId: string;
    title: string;
    section: string;
    score: number;
    content: string;
}

export interface AIResponse {
    success: boolean;
    answer: string;
    model: string;
    usage?: TokenUsage;
    sources?: Source[];
}

// Events sent by POST /api/ai/stream
export type StreamEvent =
    | { type: "sources"; sources: Source[] }
    | { type: "delta"; text: string }
    | { type: "done"; model: string; usage: TokenUsage }
    | { type: "error"; error: string };

export type ResponseState = "streaming" | "done" | "stopped";

export type AIProvider = "mock" | "ollama" | "claude";

export interface ModelOption {
    id: string;
    label: string;
}

// Response of GET /api/models
export interface ModelList {
    provider: AIProvider;
    defaultModel: string | null;
    models: ModelOption[];
}

// A document stored for HR Docs Q&A.
export interface DocumentInfo {
    id: string;
    title: string;
    filename: string;
    source: "sample" | "upload";
    chunks: number;
    createdAt: string;
}
