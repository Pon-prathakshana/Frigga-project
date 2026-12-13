import { Router } from "express";

import {
  getHistory,
  getHistoryById,
  deleteHistoryById,
} from "../controllers/historyController.js";

const router = Router();

// GET /api/history
router.get("/", getHistory);

// GET /api/history/:id
router.get("/:id", getHistoryById);

// DELETE /api/history/:id
router.delete("/:id", deleteHistoryById);

export default router;
