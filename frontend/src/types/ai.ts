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
}

export interface AIResponse {
    success: boolean;
    answer: string;
    model: string;
    usage?: {
        input_tokens: number;
        output_tokens: number;
        total_tokens: number;
    };
}
