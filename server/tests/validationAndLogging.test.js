import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { validateAnalysisInput } from "../utils/validateAnalysisInput.js";
import { formatError } from "../utils/logger.js";

describe("validateAnalysisInput - strict mode and sender fields", () => {
  it("accepts and trims a valid recruiter email and website", () => {
    const result = validateAnalysisInput({
      jobDescription: "text",
      recruiterEmail: "  hr@acme.co.in ",
      companyWebsite: " acme.co.in ",
    });
    assert.equal(result.isValid, true);
    assert.equal(result.data.recruiterEmail, "hr@acme.co.in");
    assert.equal(result.data.companyWebsite, "acme.co.in");
  });

  it("leaves the optional sender fields out of data when not given", () => {
    const result = validateAnalysisInput({ jobDescription: "text", recruiterEmail: "" });
    assert.equal(result.isValid, true);
    assert.equal("recruiterEmail" in result.data, false);
  });

  for (const [label, body, pattern] of [
    ["an array", [], /JSON object/],
    ["a string", "text", /JSON object/],
    ["an unknown field", { jobDescription: "x", role: "admin" }, /Unexpected field: role/],
    ["an object field", { jobDescription: "x", jobTitle: { a: 1 } }, /jobTitle must be text/],
    ["an invalid email", { jobDescription: "x", recruiterEmail: "a@b" }, /recruiterEmail/],
    ["an email over 254 characters", { jobDescription: "x", recruiterEmail: `${"a".repeat(250)}@b.com` }, /recruiterEmail/],
    ["an ftp website", { jobDescription: "x", companyWebsite: "ftp://acme.com" }, /companyWebsite/],
    ["a website with spaces", { jobDescription: "x", companyWebsite: "acme .com" }, /companyWebsite/],
    ["a line break in companyName", { jobDescription: "x", companyName: "Acme\nCorp" }, /not allowed/],
    ["a NUL character in the description", { jobDescription: "a\u0000b" }, /not allowed/],
  ]) {
    it(`rejects ${label}`, () => {
      const result = validateAnalysisInput(body);
      assert.equal(result.isValid, false);
      assert.ok(result.errors.some((error) => pattern.test(error)), result.errors.join(" | "));
    });
  }

  it("still allows line breaks and tabs in the description", () => {
    assert.equal(validateAnalysisInput({ jobDescription: "Line 1\n\tLine 2\r\n" }).isValid, true);
  });
});

describe("formatError (safe logging)", () => {
  it("masks emails, numbers and URLs in the message", () => {
    const line = formatError("Error saving analysis", new Error("Bad value priya@acme.com 9876543210 https://acme.com/x"));
    assert.ok(!line.includes("priya@acme.com"));
    assert.ok(!line.includes("9876543210"));
    assert.ok(!line.includes("https://acme.com"));
    assert.match(line, /^Error saving analysis: Error - /);
  });

  it("masks database credentials", () => {
    const line = formatError("Could not connect", new Error("failed mongodb://admin:s3cret@db.local:27017/x"));
    assert.ok(!line.includes("s3cret"));
    assert.ok(!line.includes("admin:"));
  });

  it("includes the error name and code but never the stack", () => {
    const error = new Error("boom");
    error.name = "MongoServerError";
    error.code = 11000;
    const line = formatError("Context", error);
    assert.equal(line, "Context: MongoServerError (code 11000) - boom");
    assert.ok(!line.includes("at "));
  });

  it("handles non-error values", () => {
    assert.equal(formatError("Context", undefined), "Context: Error");
  });
});
