import request from "supertest";

import app from "../src/app.js";

export const api = () => request(app);

// Reads a Server-Sent Events response and returns the parsed events.
export async function streamEvents(body) {

    const response = await api()
        .post("/api/ai/stream")
        .send(body)
        .buffer(true)
        .parse((res, done) => {
            let text = "";
            res.setEncoding("utf8");
            res.on("data", chunk => { text += chunk; });
            res.on("end", () => done(null, text));
        });

    const events = String(response.body)
        .split("\n\n")
        .filter(block => block.startsWith("data: "))
        .map(block => JSON.parse(block.slice(6)));

    return { response, events };
}
