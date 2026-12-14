import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  extractLinks,
  getCompanyTokens,
  getLinkIssues,
  getRegistrableDomain,
  isPersonalEmailDomain,
  parseEmail,
  parseWebsite,
} from "../utils/domainUtils.js";

describe("getRegistrableDomain", () => {
  it("handles normal and multi-part suffixes", () => {
    assert.equal(getRegistrableDomain("www.acme.com"), "acme.com");
    assert.equal(getRegistrableDomain("careers.acme.co.in"), "acme.co.in");
    assert.equal(getRegistrableDomain("jobs.hr.acme.co.uk"), "acme.co.uk");
    assert.equal(getRegistrableDomain("acme.com"), "acme.com");
    assert.equal(getRegistrableDomain("ACME.COM."), "acme.com");
  });

  it("returns IP addresses unchanged", () => {
    assert.equal(getRegistrableDomain("192.168.1.10"), "192.168.1.10");
  });
});

describe("parseEmail", () => {
  it("accepts valid addresses and returns the domain", () => {
    const parsed = parseEmail("  Priya.Sharma@Careers.Acme.co.in ");
    assert.equal(parsed.valid, true);
    assert.equal(parsed.domain, "careers.acme.co.in");
    assert.equal(parsed.registrableDomain, "acme.co.in");
  });

  for (const bad of ["", "priya", "priya@", "@acme.com", "priya@acme", "pri ya@acme.com", "a..b@acme.com", "x@-acme.com", "x@acme.c0m", 42]) {
    it(`rejects ${JSON.stringify(bad)}`, () => {
      assert.equal(parseEmail(bad).valid, false);
    });
  }

  it("rejects addresses longer than 254 characters", () => {
    assert.equal(parseEmail(`${"a".repeat(60)}@${"b".repeat(200)}.com`).valid, false);
  });
});

describe("parseWebsite (offline, never fetched)", () => {
  it("adds https:// when the scheme is missing", () => {
    const parsed = parseWebsite("acme.com/careers");
    assert.equal(parsed.valid, true);
    assert.equal(parsed.hostname, "acme.com");
  });

  it("accepts http and https only", () => {
    assert.equal(parseWebsite("http://acme.com").valid, true);
    assert.equal(parseWebsite("ftp://acme.com").valid, false);
    assert.equal(parseWebsite("javascript:alert(1)").valid, false);
  });

  for (const bad of ["", "acme", "acme .com", "https://", "https://-bad-.com", "a".repeat(201)]) {
    it(`rejects ${JSON.stringify(bad.slice(0, 30))}`, () => {
      assert.equal(parseWebsite(bad).valid, false);
    });
  }

  it("detects shorteners, IPs, punycode and credentials", () => {
    assert.equal(parseWebsite("https://bit.ly/abc").isShortener, true);
    assert.equal(parseWebsite("http://10.0.0.5/form").isIp, true);
    assert.equal(parseWebsite("https://xn--acm-9la.com").isPunycode, true);
    assert.equal(parseWebsite("https://acme.com@evil.xyz").hasCredentials, true);
    assert.equal(parseWebsite("https://acme.com@evil.xyz").registrableDomain, "evil.xyz");
  });
});

describe("isPersonalEmailDomain", () => {
  it("recognises free providers, not company domains", () => {
    assert.equal(isPersonalEmailDomain("gmail.com"), true);
    assert.equal(isPersonalEmailDomain("yahoo.co.in"), true);
    assert.equal(isPersonalEmailDomain("acme.com"), false);
  });
});

describe("extractLinks and getLinkIssues", () => {
  it("finds links and strips trailing punctuation, ignoring email domains", () => {
    const links = extractLinks("Apply at https://acme.com/jobs. Or www.acme.com, mail hr@acme.com");
    assert.deepEqual(
      links.map((link) => link.text),
      ["https://acme.com/jobs", "www.acme.com"]
    );
  });

  it("flags a company name used in someone else's domain", () => {
    const [link] = extractLinks("https://acme.jobs-portal.xyz/apply");
    const issues = getLinkIssues(link, "Acme Technologies");
    assert.ok(issues.includes("misleading-subdomain"));
    assert.ok(issues.includes("unusual-tld"));
  });

  it("does not flag the company's own subdomain", () => {
    const [link] = extractLinks("https://careers.acme.com/apply");
    assert.deepEqual(getLinkIssues(link, "Acme"), []);
  });

  it("ignores generic company words when comparing", () => {
    assert.deepEqual(getCompanyTokens("Acme Technologies Pvt Ltd"), ["acme"]);
  });
});
