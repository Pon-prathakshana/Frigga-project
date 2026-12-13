// Tests for the POST /api/analyze input validation.
// Run from the server folder with:  npm test
import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  validateAnalysisInput,
  MAX_DESCRIPTION_LENGTH,
  MAX_FIELD_LENGTH,
} from "../utils/validateAnalysisInput.js";

describe("validateAnalysisInput - valid input", () => {
  it("accepts a normal request and trims the values", () => {
    const result = validateAnalysisInput({
      companyName: "  Acme Corp  ",
      jobTitle: " Intern ",
      jobDescription: "  A normal job description.  ",
    });
    assert.equal(result.isValid, true);
    assert.deepEqual(result.errors, []);
    assert.deepEqual(result.data, {
      companyName: "Acme Corp",
      jobTitle: "Intern",
      jobDescription: "A normal job description.",
    });
  });

  it("treats companyName and jobTitle as optional", () => {
    const result = validateAnalysisInput({ jobDescription: "Some text" });
    assert.equal(result.isValid, true);
    assert.equal(result.data.companyName, "");
    assert.equal(result.data.jobTitle, "");
  });

  it(`accepts a description of exactly ${MAX_DESCRIPTION_LENGTH} characters`, () => {
    const result = validateAnalysisInput({ jobDescription: "a".repeat(MAX_DESCRIPTION_LENGTH) });
    assert.equal(result.isValid, true);
  });
});

describe("validateAnalysisInput - invalid description", () => {
  const badDescriptions = [
    ["missing", {}],
    ["empty", { jobDescription: "" }],
    ["whitespace only", { jobDescription: "   \n\t " }],
    ["not text", { jobDescription: 12345 }],
    ["too long", { jobDescription: "a".repeat(MAX_DESCRIPTION_LENGTH + 1) }],
  ];

  for (const [label, body] of badDescriptions) {
    it(`rejects a ${label} description`, () => {
      const result = validateAnalysisInput(body);
      assert.equal(result.isValid, false);
      assert.ok(result.errors.length > 0);
      assert.ok(result.errors.some((error) => error.includes("jobDescription")));
    });
  }

  it("handles an undefined or null body without crashing", () => {
    assert.equal(validateAnalysisInput(undefined).isValid, false);
    assert.equal(validateAnalysisInput(null).isValid, false);
  });
});

describe("validateAnalysisInput - invalid optional fields", () => {
  it("rejects a companyName that is not text", () => {
    const result = validateAnalysisInput({ companyName: 42, jobDescription: "text" });
    assert.equal(result.isValid, false);
    assert.ok(result.errors.some((error) => error.includes("companyName")));
  });

  it(`rejects a jobTitle longer than ${MAX_FIELD_LENGTH} characters`, () => {
    const result = validateAnalysisInput({
      jobTitle: "x".repeat(MAX_FIELD_LENGTH + 1),
      jobDescription: "text",
    });
    assert.equal(result.isValid, false);
    assert.ok(result.errors.some((error) => error.includes("jobTitle")));
  });
});
