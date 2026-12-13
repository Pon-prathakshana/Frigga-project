import { Router } from "express";

import { analyzeJobDescription } from "../controllers/analyzeController.js";

const router = Router();

// POST /api/analyze
router.post("/", analyzeJobDescription);

export default router;
