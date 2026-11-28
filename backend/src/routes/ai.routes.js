import express from "express";
import { handleAIRequest, handleAIStream }
    from "../controllers/ai.controller.js";

const router = express.Router();

router.post("/", handleAIRequest);
router.post("/stream", handleAIStream);

export default router;
