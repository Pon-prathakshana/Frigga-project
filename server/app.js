import express from "express";
import cors from "cors";

import healthRoutes from "./routes/healthRoutes.js";
import analyzeRoutes from "./routes/analyzeRoutes.js";
import historyRoutes from "./routes/historyRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";

/**
 * The Express app: middleware, routes and error handling.
 * It does NOT start listening - server.js does that after connecting to MongoDB.
 * Keeping it separate lets the tests start the app on their own port.
 */
const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:5173";

const app = express();

// Middleware
app.use(cors({ origin: CLIENT_URL }));
app.use(express.json({ limit: "100kb" }));

// Routes
app.use("/api/health", healthRoutes);
app.use("/api/analyze", analyzeRoutes);
app.use("/api/history", historyRoutes);
app.use("/api/dashboard", dashboardRoutes);

// Fallback for unknown routes
app.use((req, res) => {
  res.status(404).json({ success: false, message: "Route not found" });
});

// Error handler: always answer with JSON instead of an HTML error page.
// Express recognises an error handler by its 4 parameters, so "next" must stay.
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ success: false, message: "Invalid JSON in request body" });
  }

  if (err.type === "entity.too.large") {
    return res.status(413).json({ success: false, message: "Request body is too large" });
  }

  console.error("Unexpected server error:", err);
  return res.status(500).json({ success: false, message: "Internal server error" });
});

export default app;
