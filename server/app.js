import express from "express";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";

import healthRoutes from "./routes/healthRoutes.js";
import createAnalyzeRoutes from "./routes/analyzeRoutes.js";
import historyRoutes from "./routes/historyRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";
import { logError } from "./utils/logger.js";

/**
 * The Express app: security middleware, routes and error handling.
 * It does NOT start listening - server.js does that after connecting to MongoDB.
 * Keeping it separate lets the tests start the app on their own port.
 *
 * Intended for LOCAL, single-user use (no authentication).
 */

const DEFAULT_CLIENT_URLS = "http://localhost:5173,http://127.0.0.1:5173";

/** "a, b" -> ["a", "b"] */
export function parseAllowedOrigins(value) {
  return String(value || DEFAULT_CLIENT_URLS)
    .split(",")
    .map((origin) => origin.trim().replace(/\/$/, ""))
    .filter(Boolean);
}

function readPositiveInteger(value, fallback) {
  const number = Number.parseInt(value, 10);
  return Number.isInteger(number) && number > 0 ? number : fallback;
}

/**
 * @param {object} [options]
 * @param {string[]} [options.allowedOrigins] - origins allowed by CORS
 * @param {{ windowMs?: number, limit?: number }} [options.analyzeRateLimit]
 */
export function createApp(options = {}) {
  const allowedOrigins = options.allowedOrigins ?? parseAllowedOrigins(process.env.CLIENT_URL);
  const rateLimitOptions = {
    windowMs: readPositiveInteger(process.env.ANALYZE_RATE_LIMIT_WINDOW_MS, 60 * 1000),
    limit: readPositiveInteger(process.env.ANALYZE_RATE_LIMIT_MAX, 20),
    ...options.analyzeRateLimit,
  };

  const app = express();

  // Security headers (and removes the "X-Powered-By: Express" header)
  app.use(helmet());

  // Only the configured frontend origins may call the API from a browser.
  // Other origins simply get no CORS headers, so the browser blocks them.
  app.use(
    cors({
      origin: (origin, callback) => callback(null, !origin || allowedOrigins.includes(origin)),
      methods: ["GET", "POST", "DELETE"],
    })
  );

  // JSON bodies only, at most 100 kb
  app.use(express.json({ limit: "100kb" }));

  // Limit how often the analysis endpoint can be called (per IP address)
  const analyzeLimiter = rateLimit({
    windowMs: rateLimitOptions.windowMs,
    limit: rateLimitOptions.limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    handler: (req, res) => {
      res.status(429).json({
        success: false,
        message: "Too many analysis requests. Please wait a minute and try again.",
      });
    },
  });

  // Routes
  app.use("/api/health", healthRoutes);
  app.use("/api/analyze", createAnalyzeRoutes(analyzeLimiter));
  app.use("/api/history", historyRoutes);
  app.use("/api/dashboard", dashboardRoutes);

  // Fallback for unknown routes
  app.use((req, res) => {
    res.status(404).json({ success: false, message: "Route not found" });
  });

  // Error handler: always answer with JSON, never with a stack trace.
  // Express recognises an error handler by its 4 parameters, so "next" must stay.
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err.type === "entity.parse.failed") {
      return res.status(400).json({ success: false, message: "Invalid JSON in request body" });
    }

    if (err.type === "entity.too.large") {
      return res.status(413).json({ success: false, message: "Request body is too large" });
    }

    logError("Unexpected server error", err);
    return res.status(500).json({ success: false, message: "Internal server error" });
  });

  return app;
}

// The default app used by server.js and the integration tests
const app = createApp();
export default app;
