import { describe, it, expect } from "vitest";

import { chunkDocument, buildDocsMessage } from "../src/services/rag.service.js";
import { getMockResponse } from "../src/services/mock.service.js";

describe("chunkDocument", () => {
    it("uses the first # heading as the title and splits on ## and ### headings", () => {
        const { title, chunks } = chunkDocument([
            "# Leave Policy",
            "",
            "Owner: People Team",
            "",
            "## Annual leave",
            "You get 22 days.",
            "",
            "### Part-time staff",
            "Pro rata.",
            "",
            "## Sick leave",
            "Up to 10 days."
        ].join("\n"));

        expect(title).toBe("Leave Policy");
        expect(chunks).toEqual([
            { section: "Overview", content: "Owner: People Team" },
            { section: "Annual leave", content: "You get 22 days." },
            { section: "Part-time staff", content: "Pro rata." },
            { section: "Sick leave", content: "Up to 10 days." }
        ]);
    });

    it("skips empty sections", () => {
        const { chunks } = chunkDocument("# Title\n\n## Empty\n\n## Filled\nText");

        expect(chunks).toEqual([{ section: "Filled", content: "Text" }]);
    });

    it("splits a long section by paragraph, with overlap, keeping every chunk under the limit", () => {
        const paragraphs = Array.from({ length: 8 }, (_, i) => `Paragraph ${i + 1}. ` + "word ".repeat(40));
        const { chunks } = chunkDocument(`# Doc\n\n## Long\n${paragraphs.join("\n\n")}`);

        expect(chunks.length).toBeGreaterThan(1);
        expect(chunks.every(chunk => chunk.section === "Long")).toBe(true);
        expect(chunks.every(chunk => chunk.content.length <= 1000 + 150 + 300)).toBe(true);

        // Every paragraph appears in some chunk.
        for (let i = 1; i <= 8; i++) {
            expect(chunks.some(chunk => chunk.content.includes(`Paragraph ${i}.`))).toBe(true);
        }
    });

    it("returns no chunks for a document without text", () => {
        expect(chunkDocument("# Only a title\n\n").chunks).toEqual([]);
    });
});

describe("buildDocsMessage", () => {
    const sources = [
        { number: 1, title: "Leave Policy", section: "Carrying over", content: "Up to 5 days." },
        { number: 2, title: "Leave Policy", section: "Sick leave", content: "Up to 10 days." }
    ];

    it("numbers the sources and ends with the question", () => {
        expect(buildDocsMessage("How many days?", sources)).toBe(
            "Context documents:\n\n" +
            "[1] Leave Policy › Carrying over\nUp to 5 days.\n\n" +
            "[2] Leave Policy › Sick leave\nUp to 10 days.\n\n" +
            "Question: How many days?"
        );
    });

    it("lets the mock provider quote the best source", async () => {
        const { answer } = await getMockResponse("docs", buildDocsMessage("How many days?", sources));

        expect(answer).toBe("Mock answer (no AI). The most relevant passage is [1]:\n\nUp to 5 days.");
    });

    it("works with a single source", async () => {
        const { answer } = await getMockResponse("docs", buildDocsMessage("Q?", sources.slice(0, 1)));

        expect(answer).toContain("Up to 5 days.");
        expect(answer).not.toContain("Question:");
    });
});
