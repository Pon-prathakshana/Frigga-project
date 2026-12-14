import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { analyzeSender } from "../utils/senderAnalysis.js";

const codes = (result) => result.observations.map((item) => item.code);
const findingIds = (result) => result.findings.map((item) => item.ruleId);

describe("analyzeSender: email and website comparison (offline)", () => {
  it("says no comparison was made when neither field is entered", () => {
    const result = analyzeSender({ jobDescription: "Hello" });
    assert.deepEqual(codes(result), ["not-provided"]);
    assert.deepEqual(result.findings, []);
  });

  it("a Gmail recruiter is an observation only, never a finding", () => {
    const result = analyzeSender({ recruiterEmail: "acme.hr@gmail.com", companyWebsite: "acme.com" });
    assert.ok(codes(result).includes("personal-email"));
    assert.deepEqual(result.findings, []);
    assert.equal(result.observations.find((o) => o.code === "personal-email").severity, "info");
  });

  it("matching registrable domains are consistent but not 'verified'", () => {
    const result = analyzeSender({
      recruiterEmail: "priya@careers.acme.co.in",
      companyWebsite: "https://www.acme.co.in",
    });
    assert.deepEqual(codes(result), ["email-matches-website"]);
    assert.deepEqual(result.findings, []);
    assert.match(result.observations[0].message, /does not verify/);
  });

  it("different company domains are a possible inconsistency (finding)", () => {
    const result = analyzeSender({
      recruiterEmail: "hr@talentbridge-hiring.com",
      companyWebsite: "acme.com",
    });
    assert.ok(codes(result).includes("email-website-mismatch"));
    assert.deepEqual(findingIds(result), ["domain-mismatch"]);
  });

  it("a look-alike domain is reported as such", () => {
    const result = analyzeSender({ recruiterEmail: "hr@acme-careers.com", companyWebsite: "acme.com" });
    assert.ok(codes(result).includes("lookalike-domain"));
    assert.deepEqual(findingIds(result), ["domain-mismatch"]);
  });

  it("uses the first email in the message when the field is empty", () => {
    const result = analyzeSender({
      companyWebsite: "acme.com",
      jobDescription: "Mail your resume to jobs@acme-hr-desk.net",
    });
    assert.deepEqual(findingIds(result), ["domain-mismatch"]);
  });

  it("no comparison when only one side is available", () => {
    const result = analyzeSender({ recruiterEmail: "hr@acme.com" });
    assert.deepEqual(result.findings, []);
  });
});

describe("analyzeSender: website structure", () => {
  for (const [website, code] of [
    ["https://bit.ly/acme-jobs", "website-shortener"],
    ["http://203.0.113.7/careers", "website-ip-address"],
    ["https://xn--acm-9la.com", "website-punycode"],
    ["https://acme.com@login-portal.xyz", "website-credentials"],
  ]) {
    it(`${website} -> ${code}`, () => {
      const result = analyzeSender({ companyWebsite: website });
      assert.ok(codes(result).includes(code), codes(result).join(","));
      assert.ok(findingIds(result).includes("suspicious-links"));
    });
  }

  it("company name only in a subdomain of another domain is misleading", () => {
    const result = analyzeSender({ companyWebsite: "acme.careers-hub.com", companyName: "Acme" });
    assert.ok(codes(result).includes("website-misleading-subdomain"));
  });

  it("an unusual TLD alone is info and not scored", () => {
    const result = analyzeSender({ companyWebsite: "acme.xyz" });
    assert.ok(codes(result).includes("website-unusual-tld"));
    assert.deepEqual(result.findings, []);
  });

  it("notes links in the message that point to another domain", () => {
    const result = analyzeSender({
      companyWebsite: "acme.com",
      jobDescription: "Apply at https://forms-collect.net/acme",
    });
    assert.ok(codes(result).includes("message-links-differ"));
  });
});

describe("analyzeSender: privacy", () => {
  it("observations are fixed text without the email or domain", () => {
    const result = analyzeSender({ recruiterEmail: "priya@acme-careers.com", companyWebsite: "acme.com" });
    const json = JSON.stringify(result.observations);
    assert.ok(!json.includes("priya"));
    assert.ok(!json.includes("acme"));
    // the domains are returned separately for the live response only
    assert.equal(result.emailDomain, "acme-careers.com");
    assert.equal(result.websiteDomain, "acme.com");
  });
});
