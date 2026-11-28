import express from "express";
import {
    handleListDocuments,
    handleUploadDocument,
    handleDeleteDocument
} from "../controllers/documents.controller.js";

const router = express.Router();

router.get("/", handleListDocuments);
router.post("/", handleUploadDocument);
router.delete("/:id", handleDeleteDocument);

export default router;
