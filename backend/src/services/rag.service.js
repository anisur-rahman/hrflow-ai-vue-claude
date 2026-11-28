import pool from "../config/database.js";
import { embedTexts, EMBEDDING_DIMENSIONS } from "./embedding.service.js";

// Retrieval-augmented generation (RAG): HR documents are split into chunks,
// embedded, stored in PostgreSQL with pgvector, and the chunks closest to a
// question are given to the AI model as context.

const TOP_K = Number(process.env.RAG_TOP_K || 4);

const MAX_CHUNK_CHARS = 1000;
const CHUNK_OVERLAP_CHARS = 150;

function exposedError(message, status) {
    const error = new Error(message);
    error.status = status;
    error.expose = true;
    return error;
}

const DATABASE_DOWN_CODES = new Set(["ECONNREFUSED", "ENOTFOUND", "ETIMEDOUT", "57P03"]);

async function query(sql, params) {
    try {
        return await pool.query(sql, params);
    } catch (error) {
        if (DATABASE_DOWN_CODES.has(error.code)) {
            throw exposedError(
                "The document database is not running. Start it with: docker compose up -d",
                503
            );
        }

        throw error;
    }
}

let schemaReady = null;

// Creates the tables on first use, so no separate migration step is needed.
function ensureSchema() {
    schemaReady ??= query(`
        CREATE EXTENSION IF NOT EXISTS vector;

        CREATE TABLE IF NOT EXISTS documents (
            id          TEXT PRIMARY KEY,
            title       TEXT NOT NULL,
            filename    TEXT NOT NULL,
            source      TEXT NOT NULL DEFAULT 'upload',
            created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
        );

        CREATE TABLE IF NOT EXISTS document_chunks (
            id           BIGSERIAL PRIMARY KEY,
            document_id  TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
            chunk_index  INTEGER NOT NULL,
            section      TEXT NOT NULL,
            content      TEXT NOT NULL,
            embedding    vector(${EMBEDDING_DIMENSIONS}) NOT NULL
        );

        CREATE INDEX IF NOT EXISTS document_chunks_embedding_idx
            ON document_chunks USING hnsw (embedding vector_cosine_ops);
    `).catch(error => {
        schemaReady = null;
        throw error;
    });

    return schemaReady;
}

// pgvector accepts vectors written as '[0.1,0.2,...]'.
const toVector = embedding => `[${embedding.join(",")}]`;

// Splits a document into chunks along its Markdown headings, so each chunk
// is one coherent section. Long sections are split by paragraph with a small
// overlap so sentences at the boundary are not lost.
export function chunkDocument(text) {

    const sections = [];
    let title = "";
    let current = { heading: "Overview", lines: [] };

    for (const line of text.split(/\r?\n/)) {
        if (!title && /^#\s+/.test(line)) {
            title = line.replace(/^#\s+/, "").trim();
        } else if (/^#{2,3}\s+/.test(line)) {
            sections.push(current);
            current = { heading: line.replace(/^#{2,3}\s+/, "").trim(), lines: [] };
        } else {
            current.lines.push(line);
        }
    }
    sections.push(current);

    const chunks = [];

    for (const { heading, lines } of sections) {
        const body = lines.join("\n").trim();
        if (!body) continue;

        if (body.length <= MAX_CHUNK_CHARS) {
            chunks.push({ section: heading, content: body });
            continue;
        }

        let piece = "";

        for (const paragraph of body.split(/\n\s*\n/)) {
            if (piece && piece.length + paragraph.length > MAX_CHUNK_CHARS) {
                chunks.push({ section: heading, content: piece.trim() });
                piece = piece.slice(-CHUNK_OVERLAP_CHARS);
            }
            piece += `${paragraph}\n\n`;
        }

        if (piece.trim()) {
            chunks.push({ section: heading, content: piece.trim() });
        }
    }

    return { title, chunks };
}

function documentIdFrom(filename) {
    return filename
        .toLowerCase()
        .replace(/\.(md|txt)$/, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
}

// Adds a document, or replaces it if one with the same file name exists.
export async function addDocument({ filename, content, source = "upload" }) {

    await ensureSchema();

    const id = documentIdFrom(filename);
    if (!id) throw exposedError("Invalid file name.", 400);

    const { title, chunks } = chunkDocument(content);
    if (!chunks.length) throw exposedError("The document has no text.", 400);

    const documentTitle = title || filename.replace(/\.(md|txt)$/i, "");

    // The title and section are embedded with the text, so a chunk like
    // "Up to 5 days..." is still found by a question about leave.
    const embeddings = await embedTexts(
        chunks.map(chunk => `${documentTitle} — ${chunk.section}\n${chunk.content}`),
        "document"
    );

    const client = await pool.connect();

    try {
        await client.query("BEGIN");
        await client.query("DELETE FROM documents WHERE id = $1", [id]);
        await client.query(
            "INSERT INTO documents (id, title, filename, source) VALUES ($1, $2, $3, $4)",
            [id, documentTitle, filename, source]
        );

        for (const [index, chunk] of chunks.entries()) {
            await client.query(
                `INSERT INTO document_chunks (document_id, chunk_index, section, content, embedding)
                 VALUES ($1, $2, $3, $4, $5::vector)`,
                [id, index, chunk.section, chunk.content, toVector(embeddings[index])]
            );
        }

        await client.query("COMMIT");
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }

    return { id, title: documentTitle, filename, source, chunks: chunks.length };
}

export async function listDocuments() {

    await ensureSchema();

    const { rows } = await query(`
        SELECT d.id, d.title, d.filename, d.source, d.created_at AS "createdAt",
               COUNT(c.id)::int AS chunks
        FROM documents d
        LEFT JOIN document_chunks c ON c.document_id = d.id
        GROUP BY d.id
        ORDER BY d.title
    `);

    return rows;
}

export async function deleteDocument(id) {

    await ensureSchema();

    const { rowCount } = await query("DELETE FROM documents WHERE id = $1", [id]);
    if (!rowCount) throw exposedError("Document not found.", 404);
}

// Returns the chunks most similar to the question, best first.
export async function searchDocuments(question, limit = TOP_K) {

    await ensureSchema();

    const [embedding] = await embedTexts([question], "query");

    const { rows } = await query(`
        SELECT d.id AS "documentId", d.title, c.section, c.content,
               1 - (c.embedding <=> $1::vector) AS score
        FROM document_chunks c
        JOIN documents d ON d.id = c.document_id
        ORDER BY c.embedding <=> $1::vector
        LIMIT $2
    `, [toVector(embedding), limit]);

    if (!rows.length) {
        throw exposedError(
            "No HR documents are loaded yet. Run: npm run rag:ingest (in backend/), or upload a document.",
            404
        );
    }

    return rows.map((row, index) => ({
        number: index + 1,
        documentId: row.documentId,
        title: row.title,
        section: row.section,
        score: Math.round(row.score * 1000) / 1000,
        content: row.content
    }));
}

// The user message sent to the model: numbered sources, then the question.
export function buildDocsMessage(question, sources) {

    const context = sources
        .map(source => `[${source.number}] ${source.title} › ${source.section}\n${source.content}`)
        .join("\n\n");

    return `Context documents:\n\n${context}\n\nQuestion: ${question}`;
}
