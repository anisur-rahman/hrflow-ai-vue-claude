import { listDocuments, addDocument, deleteDocument }
    from "../services/rag.service.js";

const MAX_DOCUMENT_CHARS = 200000;

function sendError(res, error) {
    if (error.expose) {
        return res.status(error.status).json({ success: false, error: error.message });
    }

    console.error("Document request failed:", error);

    return res.status(500).json({ success: false, error: "Unable to process the document request." });
}

// GET /api/documents
export async function handleListDocuments(req, res) {
    try {
        res.json({ documents: await listDocuments() });
    } catch (error) {
        sendError(res, error);
    }
}

// POST /api/documents  { filename: "policy.md", content: "..." }
// The browser reads the file and sends its text, so no upload library is needed.
export async function handleUploadDocument(req, res) {

    const { filename, content } = req.body ?? {};

    if (
        typeof filename !== "string" ||
        !/^[\w\- .()]{1,100}\.(md|txt)$/i.test(filename)
    ) {
        return res.status(400).json({
            success: false,
            error: "Upload a .md or .txt file with a simple file name."
        });
    }

    if (
        typeof content !== "string" ||
        !content.trim() ||
        content.length > MAX_DOCUMENT_CHARS
    ) {
        return res.status(400).json({
            success: false,
            error: "The document must contain text, up to 200,000 characters."
        });
    }

    try {
        const document = await addDocument({ filename, content });
        res.status(201).json({ success: true, document });
    } catch (error) {
        sendError(res, error);
    }
}

// DELETE /api/documents/:id
export async function handleDeleteDocument(req, res) {
    try {
        await deleteDocument(req.params.id);
        res.status(204).end();
    } catch (error) {
        sendError(res, error);
    }
}
