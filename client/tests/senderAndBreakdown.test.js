// Tests for the sender field checks and the score breakdown helper.
// Run from the client folder with:  npm test
import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { validateCompanyWebsite, validateRecruiterEmail } from "../src/utils/validateSenderFields.js";
import { getScoreBreakdown, NO_INDICATORS_TEXT } from "../src/utils/scoreBreakdown.js";

describe("validateRecruiterEmail", () => {
  it("accepts empty values (the field is optional) and valid addresses", () => {
    assert.equal(validateRecruiterEmail(""), "");
    assert.equal(validateRecruiterEmail("   "), "");
    assert.equal(validateRecruiterEmail("priya.sharma@careers.acme.co.in"), "");
  });

  for (const bad of ["priya", "priya@acme", "@acme.com", "a..b@acme.com", "pri ya@acme.com"]) {
    it(`rejects "${bad}"`, () => {
      assert.match(validateRecruiterEmail(bad), /valid email/);
    });
  }

  it("rejects addresses over 254 characters", () => {
    assert.match(validateRecruiterEmail(`${"a".repeat(60)}@${"b".repeat(200)}.com`), /254/);
  });
});

describe("validateCompanyWebsite", () => {
  it("accepts empty values, bare domains and http(s) addresses", () => {
    assert.equal(validateCompanyWebsite(""), "");
    assert.equal(validateCompanyWebsite("acme.com"), "");
    assert.equal(validateCompanyWebsite("https://careers.acme.co.in/jobs"), "");
  });

  for (const bad of ["acme", "ftp://acme.com", "javascript:alert(1)", "acme .com"]) {
    it(`rejects "${bad}"`, () => {
      assert.match(validateCompanyWebsite(bad), /valid website/);
    });
  }
});

describe("getScoreBreakdown", () => {
  it("returns the separate scores for version 2 analyses", () => {
    const breakdown = getScoreBreakdown({
      scoringVersion: 2,
      riskScore: 40,
      suspiciousContentScore: 35,
      transparencyPenalty: 5,
    });
    assert.deepEqual(breakdown, {
      version: 2,
      hasBreakdown: true,
      overall: 40,
      suspiciousContent: 35,
      transparencyPenalty: 5,
      capped: false,
    });
  });

  it("marks a capped total", () => {
    const breakdown = getScoreBreakdown({
      scoringVersion: 2,
      riskScore: 100,
      suspiciousContentScore: 90,
      transparencyPenalty: 35,
    });
    assert.equal(breakdown.capped, true);
  });

  it("treats older records as version 1 without a breakdown", () => {
    assert.deepEqual(getScoreBreakdown({ riskScore: 35 }), { version: 1, hasBreakdown: false, overall: 35 });
    assert.equal(
      getScoreBreakdown({ scoringVersion: 1, riskScore: 0, suspiciousContentScore: null }).hasBreakdown,
      false
    );
  });

  it("the zero-score text never calls the offer safe or verified", () => {
    assert.match(NO_INDICATORS_TEXT, /does not mean the offer or employer is verified or safe/);
  });
});
