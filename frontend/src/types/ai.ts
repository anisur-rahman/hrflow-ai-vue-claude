export type AITask =
    | "chat"
    | "generate"
    | "summarize"
    | "rewrite"
    | "translate"
    | "keywords"
    | "article";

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

export interface AIResponse {
    success: boolean;
    answer: string;
    model: string;
    usage?: TokenUsage;
}

// Events sent by POST /api/ai/stream
export type StreamEvent =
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
