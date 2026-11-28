import axios from "axios";

import type {
    AIRequest,
    AIResponse
} from "../types/ai";

export async function askAI(
    request: AIRequest
): Promise<AIResponse> {

    const response = await axios.post<AIResponse>(
        "/api/ai",
        request,
        {
            timeout: 150000
        }
    );

    return response.data;
}
