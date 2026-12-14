/**
 * ScamSense API service.
 *
 * Every request goes to "/api/...". In development, Vite forwards these
 * requests to the Express backend (see vite.config.js), so no server address
 * or credentials live in the frontend code.
 */

const API_BASE = "/api";

/**
 * An error with the HTTP status and any validation messages from the backend.
 */
export class ApiError extends Error {
  constructor(message, status = 0, errors = []) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = errors;
  }
}

/**
 * Sends a request and returns the "data" part of the backend's JSON response.
 * Throws an ApiError when the server can't be reached or answers with an error.
 */
async function request(path, options = {}) {
  let response;

  try {
    response = await fetch(`${API_BASE}${path}`, {
      headers: { "Content-Type": "application/json" },
      ...options,
    });
  } catch {
    // fetch only throws when the request never reached the server
    throw new ApiError(
      "Cannot reach the ScamSense server. Please make sure the backend is running and try again."
    );
  }

  // Read the JSON body (the backend always answers with JSON)
  let body = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }

  if (!response.ok || !body?.success) {
    const message =
      body?.message ||
      (response.status >= 500
        ? "The server had a problem. Please try again."
        : "The request could not be completed.");
    throw new ApiError(message, response.status, body?.errors || []);
  }

  return body.data;
}

/**
 * The analyze endpoint calls the score "score", the history endpoints call it
 * "riskScore". We use "riskScore" everywhere in the frontend.
 */
function normalizeAnalysis(analysis) {
  const { score, ...rest } = analysis;
  return {
    ...rest,
    riskScore: analysis.riskScore ?? score ?? 0,
    warnings: analysis.warnings ?? [],
    recommendations: analysis.recommendations ?? [],
    // Older saved analyses have no transparency data
    transparency: analysis.transparency
      ? {
          ...analysis.transparency,
          checks: analysis.transparency.checks ?? [],
          recommendations: analysis.transparency.recommendations ?? [],
        }
      : null,
    isSampleContent: analysis.isSampleContent ?? false,
    // Scoring version 2 fields (older records: version 1, nulls)
    scoringVersion: analysis.scoringVersion ?? 1,
    suspiciousContentScore: analysis.suspiciousContentScore ?? null,
    transparencyPenalty: analysis.transparencyPenalty ?? null,
    senderAnalysis: analysis.senderAnalysis
      ? { ...analysis.senderAnalysis, observations: analysis.senderAnalysis.observations ?? [] }
      : null,
  };
}

// POST /api/analyze
// recruiterEmail and companyWebsite are optional and only sent when filled in.
export async function analyzeOffer({ companyName, jobTitle, jobDescription, recruiterEmail, companyWebsite }) {
  const body = { companyName, jobTitle, jobDescription };
  if (recruiterEmail) body.recruiterEmail = recruiterEmail;
  if (companyWebsite) body.companyWebsite = companyWebsite;

  const data = await request("/analyze", {
    method: "POST",
    body: JSON.stringify(body),
  });
  return normalizeAnalysis(data);
}

// GET /api/history (newest first)
export async function getHistory() {
  const data = await request("/history");
  return data.map(normalizeAnalysis);
}

// GET /api/history/:id
export async function getAnalysisById(id) {
  const data = await request(`/history/${encodeURIComponent(id)}`);
  return normalizeAnalysis(data);
}

// DELETE /api/history/:id
export async function deleteAnalysis(id) {
  return request(`/history/${encodeURIComponent(id)}`, { method: "DELETE" });
}

// GET /api/dashboard/stats
export async function getDashboardStats() {
  return request("/dashboard/stats");
}
