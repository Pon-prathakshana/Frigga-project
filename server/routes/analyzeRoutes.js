import { Router } from "express";

import { analyzeJobDescription } from "../controllers/analyzeController.js";

/**
 * POST /api/analyze
 * @param {Function} [limiter] - rate-limiting middleware applied before the controller
 */
export default function createAnalyzeRoutes(limiter) {
  const router = Router();
  const middleware = limiter ? [limiter] : [];

  router.post("/", ...middleware, analyzeJobDescription);

  return router;
}
