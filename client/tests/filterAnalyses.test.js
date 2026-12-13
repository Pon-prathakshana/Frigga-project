// Tests for the History page search and risk-level filter.
// Run from the client folder with:  npm test
import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { filterAnalyses, ALL_RISK_LEVELS } from "../src/utils/filterAnalyses.js";

// Newest first, like the backend returns them
const analyses = [
  { id: "3", companyName: "BrightFuture Global", jobTitle: "Data Entry Intern", riskLevel: "High Risk" },
  { id: "2", companyName: "Acme Corp", jobTitle: "Software Intern", riskLevel: "Low Risk" },
  { id: "1", companyName: "", jobTitle: "Marketing Associate", riskLevel: "Moderate Risk" },
];

const ids = (list) => list.map((analysis) => analysis.id);

describe("filterAnalyses", () => {
  it("returns everything, in the same order, with no search or filter", () => {
    assert.deepEqual(ids(filterAnalyses(analyses)), ["3", "2", "1"]);
    assert.deepEqual(ids(filterAnalyses(analyses, "   ", ALL_RISK_LEVELS)), ["3", "2", "1"]);
  });

  it("searches the company name, ignoring case", () => {
    assert.deepEqual(ids(filterAnalyses(analyses, "acme")), ["2"]);
    assert.deepEqual(ids(filterAnalyses(analyses, "BRIGHTFUTURE")), ["3"]);
  });

  it("searches the job title", () => {
    assert.deepEqual(ids(filterAnalyses(analyses, "intern")), ["3", "2"]);
    assert.deepEqual(ids(filterAnalyses(analyses, "marketing")), ["1"]);
  });

  it("filters by risk level", () => {
    assert.deepEqual(ids(filterAnalyses(analyses, "", "High Risk")), ["3"]);
    assert.deepEqual(ids(filterAnalyses(analyses, "", "Moderate Risk")), ["1"]);
  });

  it("combines search and risk filter", () => {
    assert.deepEqual(ids(filterAnalyses(analyses, "intern", "Low Risk")), ["2"]);
    assert.deepEqual(ids(filterAnalyses(analyses, "acme", "High Risk")), []);
  });

  it("handles missing company or title values", () => {
    const withMissing = [{ id: "9", riskLevel: "Low Risk" }];
    assert.deepEqual(ids(filterAnalyses(withMissing, "anything")), []);
    assert.deepEqual(ids(filterAnalyses(withMissing)), ["9"]);
  });

  it("does not change the original list", () => {
    const copy = structuredClone(analyses);
    filterAnalyses(analyses, "acme", "Low Risk");
    assert.deepEqual(analyses, copy);
  });
});
