// Integration tests: the real Express app + a real (separate) MongoDB test database.
//
// Safety:
// - Uses MONGO_URI_TEST, or mongodb://127.0.0.1:27017/scamsense_test by default.
// - Refuses to run unless the database name ends with "_test",
//   so the real "scamsense" database is never touched.
// - Only the "analyses" collection of the TEST database is emptied.
// - If MongoDB is not reachable, these tests are SKIPPED (not passed).
import "dotenv/config";
import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";

import app from "../app.js";
import Analysis from "../models/Analysis.js";
import { connectDB, disconnectDB } from "../config/db.js";
import { REDACTED } from "../utils/redactSensitive.js";

const TEST_URI = process.env.MONGO_URI_TEST || "mongodb://127.0.0.1:27017/scamsense_test";

// Database name = the part after the last "/" (and before any "?")
const testDbName = TEST_URI.split("?")[0].split("/").pop();
if (!testDbName.endsWith("_test")) {
  throw new Error(
    `Refusing to run integration tests: database "${testDbName}" does not end with "_test".`
  );
}

// Try to connect once. If it fails, skip the suite with a clear reason.
let skipReason = false;
try {
  await connectDB(TEST_URI, { serverSelectionTimeoutMS: 3000 });
} catch (error) {
  skipReason = `MongoDB is not reachable at ${TEST_URI} (${error.message})`;
}

describe("API integration (MongoDB test database)", { skip: skipReason }, () => {
  let server;
  let baseUrl;

  // Small helper to call the API and read the JSON body
  async function request(method, path, body) {
    const response = await fetch(`${baseUrl}${path}`, {
      method,
      headers: body ? { "Content-Type": "application/json" } : {},
      body: body ? JSON.stringify(body) : undefined,
    });
    return { status: response.status, body: await response.json() };
  }

  before(async () => {
    // Extra safety check: make sure we really are on the test database
    assert.equal(mongoose.connection.name, testDbName);
    await Analysis.deleteMany({});

    // Start the app on a random free port
    server = app.listen(0);
    await new Promise((resolve) => server.once("listening", resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}`;
  });

  after(async () => {
    await Analysis.deleteMany({});
    await new Promise((resolve) => server.close(resolve));
  });

  const suspiciousOffer = {
    companyName: "Fake Corp",
    jobTitle: "Remote Intern",
    jobDescription: "Pay Rs 1500 to confirm your seat. Share your OTP with our HR team.",
  };
  const normalOffer = {
    companyName: "Acme Corp",
    jobTitle: "Software Intern",
    jobDescription: "Two interview rounds. Monthly stipend. Apply via our careers page.",
  };

  let suspiciousId;
  let normalId;

  it("POST /api/analyze saves the analysis and returns its id", async () => {
    const { status, body } = await request("POST", "/api/analyze", suspiciousOffer);

    assert.equal(status, 200);
    assert.equal(body.success, true);
    assert.ok(mongoose.isValidObjectId(body.data.id));
    assert.ok(body.data.createdAt);

    // The existing response fields are still there
    assert.equal(body.data.companyName, "Fake Corp");
    assert.equal(body.data.jobTitle, "Remote Intern");
    assert.equal(body.data.score, 70);
    assert.equal(body.data.riskLevel, "High Risk");
    assert.equal(body.data.warnings.length, 2);
    assert.ok(body.data.recommendations.length > 0);
    assert.match(body.data.disclaimer, /cannot confirm/i);

    // The live response shows the phrase as written
    assert.equal(body.data.warnings[0].matchedPhrase, "Pay Rs 1500 to confirm");

    suspiciousId = body.data.id;
  });

  it("stores no job description and redacts sensitive values", async () => {
    const saved = await Analysis.findById(suspiciousId).lean();

    assert.equal(saved.riskScore, 70);
    assert.equal(saved.riskLevel, "High Risk");
    assert.equal(saved.jobDescription, undefined);
    assert.ok(!JSON.stringify(saved).includes("your seat"));
    assert.equal(saved.warnings[0].matchedPhrase, `Pay Rs ${REDACTED} to confirm`);
    assert.ok(saved.createdAt instanceof Date);
    assert.ok(saved.updatedAt instanceof Date);
  });

  it("POST /api/analyze with an empty description returns 400 and saves nothing", async () => {
    const before = await Analysis.countDocuments();
    const { status, body } = await request("POST", "/api/analyze", { jobDescription: "   " });

    assert.equal(status, 400);
    assert.equal(body.success, false);
    assert.equal(await Analysis.countDocuments(), before);
  });

  it("GET /api/history returns the newest analysis first", async () => {
    const created = await request("POST", "/api/analyze", normalOffer);
    assert.equal(created.status, 200);
    assert.equal(created.body.data.score, 0);
    normalId = created.body.data.id;

    const { status, body } = await request("GET", "/api/history");

    assert.equal(status, 200);
    assert.equal(body.success, true);
    assert.equal(body.count, 2);
    assert.deepEqual(
      body.data.map((item) => item.id),
      [normalId, suspiciousId]
    );
    assert.equal(body.data[1].riskScore, 70);
  });

  it("GET /api/history/:id returns one analysis", async () => {
    const { status, body } = await request("GET", `/api/history/${suspiciousId}`);

    assert.equal(status, 200);
    assert.equal(body.data.id, suspiciousId);
    assert.equal(body.data.companyName, "Fake Corp");
    assert.equal(body.data.warnings[0].matchedPhrase, `Pay Rs ${REDACTED} to confirm`);
  });

  it("GET /api/history/:id handles invalid and missing IDs", async () => {
    const invalid = await request("GET", "/api/history/not-a-valid-id");
    assert.equal(invalid.status, 400);
    assert.equal(invalid.body.message, "Invalid analysis ID");

    const missingId = new mongoose.Types.ObjectId().toString();
    const missing = await request("GET", `/api/history/${missingId}`);
    assert.equal(missing.status, 404);
    assert.equal(missing.body.message, "Analysis not found");
  });

  it("GET /api/dashboard/stats returns counts and the average score", async () => {
    const { status, body } = await request("GET", "/api/dashboard/stats");

    assert.equal(status, 200);
    assert.deepEqual(body.data, {
      totalAnalyses: 2,
      highRiskCount: 1,
      moderateRiskCount: 0,
      lowRiskCount: 1,
      averageRiskScore: 35, // (70 + 0) / 2
    });
  });

  it("DELETE /api/history/:id deletes once, then returns 404", async () => {
    const first = await request("DELETE", `/api/history/${normalId}`);
    assert.equal(first.status, 200);
    assert.equal(first.body.data.id, normalId);
    assert.equal(await Analysis.findById(normalId), null);

    const second = await request("DELETE", `/api/history/${normalId}`);
    assert.equal(second.status, 404);

    const invalid = await request("DELETE", "/api/history/123");
    assert.equal(invalid.status, 400);
  });

  it("malformed JSON returns 400", async () => {
    const response = await fetch(`${baseUrl}/api/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{ not json",
    });
    assert.equal(response.status, 400);
    assert.equal((await response.json()).message, "Invalid JSON in request body");
  });

  it("the Analysis model only accepts whole-number scores from 0 to 100", async () => {
    const make = (riskScore) =>
      new Analysis({ riskScore, riskLevel: "High Risk", disclaimer: "test" });

    await assert.rejects(make(101).validate());
    await assert.rejects(make(-1).validate());
    await assert.rejects(make(50.5).validate());
    await assert.doesNotReject(make(100).validate());
    await assert.doesNotReject(make(0).validate());
  });

  // ---------- Recruitment Transparency Check ----------

  const ppoOffer = {
    companyName: "",
    jobTitle: "Software Intern",
    jobDescription:
      "Congratulations! You have been selected for our hybrid internship. " +
      "A pre-placement offer (PPO) may follow based on performance. " +
      "Contact priya.sharma@gmail.com or +91 98765 43210.\n\n" +
      "Regards,\nHR Team\n\nFICTIONAL SAMPLE — NOT AN ACTUAL OFFER",
  };
  let ppoId;

  it("POST /api/analyze returns transparency and isSampleContent (penalty only, no suspicious content)", async () => {
    const { status, body } = await request("POST", "/api/analyze", ppoOffer);

    assert.equal(status, 200);
    // Version 2: company (15) + recruiter (5) + website (5) missing; contact present
    assert.equal(body.data.suspiciousContentScore, 0);
    assert.equal(body.data.transparencyPenalty, 25);
    assert.equal(body.data.score, 25);
    assert.equal(body.data.riskLevel, "Low Risk");
    assert.equal(body.data.isSampleContent, true);
    assert.equal(body.data.transparency.status, "Insufficient Information");
    assert.equal(body.data.transparency.checks.length, 4);
    assert.ok(body.data.transparency.recommendations.length > 0);
    assert.match(body.data.transparency.note, /does not establish employer authenticity/);

    ppoId = body.data.id;
  });

  it("stores the transparency result without the description or any found contact values", async () => {
    const saved = await Analysis.findById(ppoId).lean();
    const json = JSON.stringify(saved);

    assert.equal(saved.isSampleContent, true);
    assert.equal(saved.transparency.status, "Insufficient Information");
    assert.equal(saved.jobDescription, undefined);
    assert.ok(!json.includes("priya.sharma"));
    assert.ok(!json.includes("98765"));
    assert.ok(!json.includes("hybrid internship"));
  });

  it("GET /api/history/:id returns the stored transparency result", async () => {
    const { status, body } = await request("GET", `/api/history/${ppoId}`);

    assert.equal(status, 200);
    assert.equal(body.data.isSampleContent, true);
    assert.equal(body.data.transparency.status, "Insufficient Information");
    assert.deepEqual(
      body.data.transparency.checks.map((check) => check.id),
      ["companyName", "recruiter", "contactInfo", "website"]
    );
  });

  it("records saved before this feature are returned with transparency null", async () => {
    // Insert directly, without the new fields, like an older record
    const now = new Date();
    const { insertedId } = await Analysis.collection.insertOne({
      companyName: "Older Record Co",
      jobTitle: "Intern",
      riskScore: 10,
      riskLevel: "Low Risk",
      warnings: [],
      recommendations: [],
      disclaimer: "test",
      createdAt: now,
      updatedAt: now,
    });

    const one = await request("GET", `/api/history/${insertedId}`);
    assert.equal(one.status, 200);
    assert.equal(one.body.data.transparency, null);
    assert.equal(one.body.data.isSampleContent, false);

    const list = await request("GET", "/api/history");
    const older = list.body.data.find((item) => item.id === insertedId.toString());
    assert.equal(older.transparency, null);
    assert.equal(older.isSampleContent, false);
  });

  // ---------- Scoring version 2 ----------

  const v2Offer = {
    companyName: "Northwind Analytics",
    jobTitle: "Data Intern",
    recruiterEmail: "asha.rao@northwind-careers-hr.com",
    companyWebsite: "https://www.northwind-analytics.com",
    jobDescription:
      "We are happy to inform you that you have been selected for the Data Intern role after reviewing your resume. " +
      "Please pay the refundable training charges of Rs 2,500 via UPI to confirm your joining. " +
      "Install AnyDesk so our HR team can verify your documents.\n\nRegards,\nAsha Rao",
  };
  let v2Id;

  it("POST /api/analyze returns the version 2 breakdown and sender observations", async () => {
    const { status, body } = await request("POST", "/api/analyze", v2Offer);

    assert.equal(status, 200);
    assert.equal(body.data.scoringVersion, 2);
    // payment group 35 + remote access 30 + domain mismatch 20 = 85
    assert.equal(body.data.suspiciousContentScore, 85);
    assert.equal(typeof body.data.transparencyPenalty, "number");
    assert.equal(body.data.score, Math.min(100, 85 + body.data.transparencyPenalty));
    assert.equal(body.data.riskLevel, "High Risk");
    assert.match(body.data.scoreExplanation, /not confirmed fraud/);

    const uncounted = body.data.warnings.filter((warning) => warning.counted === false);
    assert.ok(uncounted.length >= 1, "the UPI warning overlaps the fee warning");
    assert.ok(uncounted.every((warning) => warning.points === 0));

    // The live response may show the domains...
    assert.equal(body.data.senderAnalysis.emailDomain, "northwind-careers-hr.com");
    assert.ok(body.data.senderAnalysis.observations.length > 0);

    v2Id = body.data.id;
  });

  it("stores the version 2 summary without the email, website, domains or description", async () => {
    const saved = await Analysis.findById(v2Id).lean();
    const json = JSON.stringify(saved);

    assert.equal(saved.scoringVersion, 2);
    assert.equal(saved.suspiciousContentScore, 85);
    assert.equal(typeof saved.transparencyPenalty, "number");
    assert.ok(saved.senderAnalysis.observations.length > 0);

    assert.equal(saved.recruiterEmail, undefined);
    assert.equal(saved.companyWebsite, undefined);
    assert.equal(saved.jobDescription, undefined);
    assert.ok(!json.includes("asha.rao"));
    assert.ok(!json.includes("northwind-careers-hr"));
    assert.ok(!json.includes("northwind-analytics.com"));
    assert.ok(!json.includes("verify your documents"));
  });

  it("GET /api/history/:id returns the stored version 2 fields", async () => {
    const { status, body } = await request("GET", `/api/history/${v2Id}`);

    assert.equal(status, 200);
    assert.equal(body.data.scoringVersion, 2);
    assert.equal(body.data.suspiciousContentScore, 85);
    assert.ok(body.data.senderAnalysis.observations.every((item) => item.code && item.message));
    assert.equal(body.data.senderAnalysis.emailDomain, undefined);
  });

  it("a version 1 record is returned as version 1 and is not recalculated", async () => {
    const now = new Date();
    const { insertedId } = await Analysis.collection.insertOne({
      companyName: "Legacy Co",
      jobTitle: "",
      riskScore: 35,
      riskLevel: "Moderate Risk",
      warnings: [{ rule: "Upfront fees or deposits", matchedPhrase: "registration fee", points: 35, explanation: "", recommendation: "" }],
      recommendations: [],
      disclaimer: "test",
      createdAt: now,
      updatedAt: now,
    });

    const { body } = await request("GET", `/api/history/${insertedId}`);
    assert.equal(body.data.scoringVersion, 1);
    assert.equal(body.data.riskScore, 35);
    assert.equal(body.data.suspiciousContentScore, null);
    assert.equal(body.data.transparencyPenalty, null);
    assert.equal(body.data.senderAnalysis, null);
    assert.equal(body.data.warnings[0].counted, true);

    const stored = await Analysis.collection.findOne({ _id: insertedId });
    assert.equal(stored.scoringVersion, undefined, "reading must not write a version");
  });

  it("the dashboard still works with version 1 and version 2 records together", async () => {
    const { status, body } = await request("GET", "/api/dashboard/stats");
    assert.equal(status, 200);
    assert.equal(body.data.totalAnalyses, await Analysis.countDocuments());
  });

  it("POST /api/analyze rejects unexpected fields without saving", async () => {
    const before = await Analysis.countDocuments();
    const { status } = await request("POST", "/api/analyze", { jobDescription: "text", extra: 1 });
    assert.equal(status, 400);
    assert.equal(await Analysis.countDocuments(), before);
  });
});

// Always close the connection so `npm test` exits on its own
after(async () => {
  await disconnectDB();
});
