// Security tests for the Express app.
// These requests never reach MongoDB (they are rejected earlier), so no
// database is needed.
import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";

import { createApp, parseAllowedOrigins } from "../app.js";
import { isValidAnalysisId } from "../controllers/historyController.js";

const ALLOWED_ORIGIN = "http://localhost:5173";

async function startApp(options) {
  const server = createApp(options).listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  return { server, baseUrl: `http://127.0.0.1:${server.address().port}` };
}

async function post(baseUrl, body, headers = {}) {
  const response = await fetch(`${baseUrl}/api/analyze`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
  return { status: response.status, headers: response.headers, body: await response.json() };
}

describe("Security: headers, CORS, validation and IDs", () => {
  let server;
  let baseUrl;

  before(async () => {
    ({ server, baseUrl } = await startApp({
      allowedOrigins: [ALLOWED_ORIGIN],
      analyzeRateLimit: { limit: 1000 },
    }));
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  it("sends Helmet security headers and hides X-Powered-By", async () => {
    const response = await fetch(`${baseUrl}/api/health`);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("x-content-type-options"), "nosniff");
    assert.ok(response.headers.get("content-security-policy"));
    assert.ok(response.headers.get("x-frame-options"));
    assert.equal(response.headers.get("x-powered-by"), null);
  });

  it("allows the configured frontend origin", async () => {
    const response = await fetch(`${baseUrl}/api/health`, { headers: { Origin: ALLOWED_ORIGIN } });
    assert.equal(response.headers.get("access-control-allow-origin"), ALLOWED_ORIGIN);
  });

  it("gives other origins no CORS permission", async () => {
    const response = await fetch(`${baseUrl}/api/health`, { headers: { Origin: "https://evil.example" } });
    assert.equal(response.headers.get("access-control-allow-origin"), null);
  });

  const invalidBodies = [
    ["an array body", [{ jobDescription: "text" }], /JSON object/],
    ["a nested object", { jobDescription: { $gt: "" } }, /jobDescription/],
    ["an array field", { jobDescription: "text", companyName: ["a", "b"] }, /companyName must be text/],
    ["an unexpected field", { jobDescription: "text", isAdmin: true }, /Unexpected field: isAdmin/],
    ["an invalid email", { jobDescription: "text", recruiterEmail: "not-an-email" }, /recruiterEmail/],
    ["an invalid website", { jobDescription: "text", companyWebsite: "javascript:alert(1)" }, /companyWebsite/],
    ["a NUL character", { jobDescription: "text\u0000more" }, /not allowed/],
    ["a number description", { jobDescription: 5 }, /jobDescription/],
  ];

  for (const [label, body, messagePattern] of invalidBodies) {
    it(`rejects ${label} with 400`, async () => {
      const result = await post(baseUrl, body);
      assert.equal(result.status, 400);
      assert.equal(result.body.success, false);
      assert.ok(result.body.errors.some((error) => messagePattern.test(error)), result.body.errors.join(" | "));
    });
  }

  it("rejects a JSON string body (non-object) with 400", async () => {
    const result = await post(baseUrl, '"just a string"');
    assert.equal(result.status, 400);
  });

  it("keeps the 100 kb request size limit (413)", async () => {
    const result = await post(baseUrl, { jobDescription: "a".repeat(110 * 1024) });
    assert.equal(result.status, 413);
    assert.equal(result.body.message, "Request body is too large");
  });

  it("malformed JSON returns a short message without a stack trace", async () => {
    const result = await post(baseUrl, "{ not json");
    assert.equal(result.status, 400);
    assert.deepEqual(Object.keys(result.body).sort(), ["message", "success"]);
    assert.ok(!JSON.stringify(result.body).includes("at "));
  });

  it("rejects 12-character IDs that Mongoose alone would accept", async () => {
    for (const method of ["GET", "DELETE"]) {
      const response = await fetch(`${baseUrl}/api/history/aaaaaaaaaaaa`, { method });
      assert.equal(response.status, 400);
      assert.equal((await response.json()).message, "Invalid analysis ID");
    }
  });

  it("isValidAnalysisId accepts only 24 hexadecimal characters", () => {
    assert.equal(isValidAnalysisId("6650f1c2a1b2c3d4e5f60718"), true);
    assert.equal(isValidAnalysisId("aaaaaaaaaaaa"), false);
    assert.equal(isValidAnalysisId("6650f1c2a1b2c3d4e5f6071z"), false);
    assert.equal(isValidAnalysisId({ $ne: null }), false);
  });

  it("unknown routes return JSON 404", async () => {
    const response = await fetch(`${baseUrl}/api/nope`);
    assert.equal(response.status, 404);
    assert.equal((await response.json()).success, false);
  });
});

describe("Security: rate limiting on POST /api/analyze", () => {
  let server;
  let baseUrl;

  before(async () => {
    ({ server, baseUrl } = await startApp({ analyzeRateLimit: { limit: 2, windowMs: 60000 } }));
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  it("returns 429 with a JSON message after the limit", async () => {
    // Invalid bodies are enough: the limiter runs before validation
    const first = await post(baseUrl, {});
    const second = await post(baseUrl, {});
    const third = await post(baseUrl, {});

    assert.equal(first.status, 400);
    assert.equal(second.status, 400);
    assert.equal(third.status, 429);
    assert.equal(third.body.success, false);
    assert.match(third.body.message, /Too many analysis requests/);
    assert.ok(third.headers.get("ratelimit-policy") || third.headers.get("ratelimit"));
  });

  it("does not rate-limit other endpoints", async () => {
    const response = await fetch(`${baseUrl}/api/health`);
    assert.equal(response.status, 200);
  });
});

describe("parseAllowedOrigins", () => {
  it("splits a comma-separated list and trims trailing slashes", () => {
    assert.deepEqual(parseAllowedOrigins("http://localhost:5173/, http://127.0.0.1:5173"), [
      "http://localhost:5173",
      "http://127.0.0.1:5173",
    ]);
  });

  it("defaults to the local Vite addresses", () => {
    assert.deepEqual(parseAllowedOrigins(""), ["http://localhost:5173", "http://127.0.0.1:5173"]);
  });
});
