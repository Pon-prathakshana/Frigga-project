// Sender and URL analysis (offline only).
//
// Compares the recruiter email domain with the company website domain,
// and checks the website for misleading structures. Nothing is fetched,
// visited or resolved, and nothing here can VERIFY an employer.
//
// Observations use fixed text only, so they can be stored without saving
// the email address or website the user typed.

import {
  extractLinks,
  getCompanyTokens,
  getLinkIssues,
  isPersonalEmailDomain,
  parseEmail,
  parseWebsite,
  WARNING_LINK_ISSUES,
} from "./domainUtils.js";

const MESSAGE_EMAIL_PATTERN = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/;

// code -> { severity, message }. "warning" observations are also scored
// through the "suspicious-links" or "domain-mismatch" rule.
export const OBSERVATIONS = {
  "not-provided": {
    severity: "info",
    message:
      "No recruiter email or company website was entered, so no domain comparison was made.",
  },
  "personal-email": {
    severity: "info",
    message:
      "The recruiter uses a personal email provider (such as Gmail). This is common in scams but is also used by some small recruiters, so it is not scored. Ask for an address on the company's own domain.",
  },
  "email-matches-website": {
    severity: "info",
    message:
      "The recruiter's email domain matches the company website you entered. This is consistent, but it does not verify the employer.",
  },
  "email-website-mismatch": {
    severity: "warning",
    message:
      "The recruiter's email domain is different from the company website you entered. This may be impersonation, or the company may recruit through an agency or parent company.",
  },
  "lookalike-domain": {
    severity: "warning",
    message:
      "The recruiter's email domain looks similar to the company website but is a different domain. Look-alike domains are often used to impersonate companies.",
  },
  "website-shortener": {
    severity: "warning",
    message: "The company website you entered is a link shortener, which hides the real address.",
  },
  "website-ip-address": {
    severity: "warning",
    message: "The company website you entered is a raw IP address instead of a domain name.",
  },
  "website-punycode": {
    severity: "warning",
    message:
      "The company website contains an encoded (punycode) name, which can imitate another domain with look-alike characters.",
  },
  "website-credentials": {
    severity: "warning",
    message:
      "The company website contains text before an @ sign. Browsers ignore that part, so the real domain is different from what it appears to be.",
  },
  "website-misleading-subdomain": {
    severity: "warning",
    message:
      "The company name appears only in a subdomain of the website; the domain that is actually visited belongs to someone else.",
  },
  "website-unusual-tld": {
    severity: "info",
    message:
      "The website uses a less common top-level domain that is often cheap to register. This alone is not a warning sign.",
  },
  "message-links-differ": {
    severity: "info",
    message:
      "Links in the message point to a different domain than the company website you entered.",
  },
};

const WEBSITE_ISSUE_CODES = {
  shortener: "website-shortener",
  "ip-address": "website-ip-address",
  punycode: "website-punycode",
  credentials: "website-credentials",
  "misleading-subdomain": "website-misleading-subdomain",
  "unusual-tld": "website-unusual-tld",
};

function observation(code) {
  return { code, ...OBSERVATIONS[code] };
}

/** "acme" from "acme.co.in" */
function mainLabel(registrableDomain) {
  return registrableDomain.split(".")[0];
}

function isLookalike(emailDomain, websiteDomain, companyName) {
  const emailLabel = mainLabel(emailDomain);
  const websiteLabel = mainLabel(websiteDomain);
  if (websiteLabel.length >= 3 && emailLabel !== websiteLabel && emailLabel.includes(websiteLabel)) {
    return true;
  }
  return getCompanyTokens(companyName).some(
    (token) => emailLabel.includes(token) && !websiteLabel.includes(token)
  );
}

/**
 * @param {{ recruiterEmail?, companyWebsite?, companyName?, jobDescription? }} input
 * @returns {{
 *   observations: {code, severity, message}[],
 *   findings: {ruleId, detail}[],          // scored by analyzeSuspiciousContent
 *   emailDomain: string, websiteDomain: string   // live response only, NOT stored
 * }}
 */
export function analyzeSender({
  recruiterEmail = "",
  companyWebsite = "",
  companyName = "",
  jobDescription = "",
} = {}) {
  const text = typeof jobDescription === "string" ? jobDescription : "";
  const observations = [];
  const findings = [];

  // Email: the form field, otherwise the first address in the message
  const messageEmail = (text.match(MESSAGE_EMAIL_PATTERN) || [""])[0];
  const email = parseEmail(recruiterEmail || messageEmail);
  const website = parseWebsite(companyWebsite);

  if (!recruiterEmail && !companyWebsite) {
    observations.push(observation("not-provided"));
  }

  const personalEmail = email.valid && isPersonalEmailDomain(email.domain);
  if (personalEmail) observations.push(observation("personal-email"));

  // Problems with the website itself
  if (website.valid) {
    const issues = getLinkIssues(website, companyName);
    for (const issue of issues) observations.push(observation(WEBSITE_ISSUE_CODES[issue]));

    const scored = issues.filter((issue) => WARNING_LINK_ISSUES.has(issue));
    if (scored.length > 0) {
      findings.push({ ruleId: "suspicious-links", detail: "Company website field" });
    }
  }

  // Email domain vs website domain: only when both are available,
  // and never for personal email providers.
  if (email.valid && website.valid && !personalEmail && !website.isShortener && !website.isIp) {
    if (email.registrableDomain === website.registrableDomain) {
      observations.push(observation("email-matches-website"));
    } else {
      // A brand plus a hiring suffix on a different domain warrants review.
      const brand = mainLabel(website.registrableDomain).replaceAll("-", "");
      const label = mainLabel(email.registrableDomain).replaceAll("-", "");
      const hiringImitation = brand.length >= 5 && label.startsWith(brand) &&
        /^(?:jobs|careers|hiring|recruitment|hr|recruiting)$/.test(label.slice(brand.length));
      const lookalike = hiringImitation || isLookalike(email.registrableDomain, website.registrableDomain, companyName);
      observations.push(observation(lookalike ? "lookalike-domain" : "email-website-mismatch"));
      findings.push({ ruleId: "domain-mismatch", hiringImitation, detail: hiringImitation ? "Sender domain repeats the website name with a hiring suffix" : "Recruiter email vs company website" });
    }
  }

  // Links in the message that point somewhere other than the website entered
  if (website.valid) {
    const differs = extractLinks(text).some(
      (link) => !link.isNonWebsite && link.registrableDomain !== website.registrableDomain
    );
    if (differs) observations.push(observation("message-links-differ"));
  }

  return {
    observations,
    findings,
    emailDomain: email.valid ? email.domain : "",
    websiteDomain: website.valid ? website.hostname : "",
  };
}
