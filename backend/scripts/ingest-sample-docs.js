// Loads the sample HR documents from backend/data/hr-docs into the vector database.
// Usage (from backend/): npm run rag:ingest
// Running it again replaces the sample documents, so it is safe to repeat.
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import pool from "../src/config/database.js";
import { addDocument } from "../src/services/rag.service.js";

const docsDir = path.join(
    path.dirname(fileURLToPath(import.meta.url)),
    "../data/hr-docs"
);

try {
    const files = (await readdir(docsDir)).filter(file => /^[^.].*\.md$/.test(file)).sort();

    for (const filename of files) {
        const content = await readFile(path.join(docsDir, filename), "utf8");
        const document = await addDocument({ filename, content, source: "sample" });

        console.log(`Loaded ${document.title} (${document.chunks} chunks)`);
    }

    console.log(`Done: ${files.length} documents.`);
} catch (error) {
    console.error(`Ingest failed: ${error.message}`);
    process.exitCode = 1;
} finally {
    await pool.end();
}
