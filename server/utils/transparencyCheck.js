// Recruitment Transparency Check
//
// Reports how much verifiable employer information a message contains.
// From scoring version 2, each missing item adds a SMALL penalty to the overall
// score. The penalty represents uncertainty, not confirmed fraud.
//
// Only true/false results, points and fixed text are returned: never the
// names, emails, URLs or phone numbers that were found.

import { extractLinks, parseEmail, parseWebsite } from "./domainUtils.js";

export const TRANSPARENCY_STATUSES = [
  "Information Available",
  "Limited Information",
  "Insufficient Information",
  "Not Assessed",
];

// Penalty points for each missing item (provisional weights).
export const TRANSPARENCY_WEIGHTS = {
  companyName: 15,
  recruiter: 5,
  contactInfo: 10,
  website: 5,
};

export const MAX_TRANSPARENCY_PENALTY = 35;

// Minimum context before missing information is penalised.
export const MIN_CONTEXT_WORDS = 25;
export const MIN_RECRUITMENT_TERMS = 2;

export const TRANSPARENCY_NOTE =
  "Information availability does not establish employer authenticity. " +
  "A message can include complete details and still be fraudulent, and a genuine offer can be brief. " +
  "Transparency points reflect uncertainty caused by missing employer information; they do not indicate confirmed fraud.";

const NOT_ASSESSED_NOTE =
  "The message is too short or does not read like a recruitment message, so missing information was not scored.";

const GENERAL_VERIFICATION_STEPS = [
  "Search for the company's official careers page yourself and confirm the role is listed there.",
  "Ask for the offer terms in writing, including any conditions such as pre-placement offer (PPO) criteria, stipend and duration.",
];

// ---------- Patterns ----------

// "Acme Technologies Pvt Ltd", "BrightFuture Global Solutions"
const COMPANY_SUFFIX_PATTERN =
  /\b[A-Z][A-Za-z0-9&'-]*(?:[ \t]+[A-Z][A-Za-z0-9&'-]*)*[ \t]+(?:Pvt\.?[ \t]*Ltd\.?|Private[ \t]+Limited|Limited|Ltd\.?|Inc\.?|LLC|LLP|Corp\.?|Corporation|Technologies|Solutions|Systems|Labs|Consulting|Group)(?![A-Za-z])/;

// "Company: ...", "Organisation - ..."
const COMPANY_LABEL_PATTERN =
  /\b(?:company|organi[sz]ation|employer)(?:[ \t]+name)?[ \t]*[:\-][ \t]*[A-Za-z0-9]/i;

const COMPANY_WORD_PATTERN =
  /\b(?:Pvt|Ltd|Limited|Inc|LLC|LLP|Corp|Corporation|Technologies|Solutions|Systems|Labs|Consulting|Group)\b/;

// Sign-off on its own line, optionally followed by ", Name" on the same line.
// "Thanks for applying" does NOT match, because the sign-off must end the line
// or be followed by punctuation.
const SIGN_OFF_PATTERN =
  /^[ \t]*(?:best[ \t]+regards|kind[ \t]+regards|warm[ \t]+regards|with[ \t]+regards|thanks[ \t]+(?:and|&)[ \t]+regards|regards|sincerely|yours[ \t]+(?:sincerely|faithfully|truly)|best[ \t]+wishes|thanks|thank[ \t]+you)[ \t]*(?:[,!.:\-][ \t]*(.*))?$/gim;

const GENERIC_SIGNATURE_PATTERN =
  /\b(?:hr|human[ \t]+resources?|recruit\w*|hiring|talent|team|department|dept|management|admin\w*|careers?|desk|office|placement|staffing|manager)\b/i;

// 1 to 4 capitalised words: "Priya Sharma", "R. Kumar", "PRIYA SHARMA"
const PERSON_NAME_PATTERN = /^[A-Z][A-Za-z'.-]*(?:[ \t]+[A-Z][A-Za-z'.-]*){0,3}$/;

const NOT_A_NAME_WORDS = /^(?:the|our|your|we|team|all|everyone|please)\b/i;

const MY_NAME_PATTERN = /\bmy name is[ \t]+[A-Z][a-z]+/;

const EMAIL_PATTERN = /[\w.+-]+@([\w-]+(?:\.[\w-]+)+)/g;

// At least 10 digits, optionally with +country code, spaces or dashes
const PHONE_PATTERN = /(?:\+\d{1,3}[\s-]?)?\d(?:[\s-]?\d){9,}/;

// Words that show the text is about recruitment
const RECRUITMENT_TERMS = [
  /\boffers?\b/i,
  /\bintern(?:ship)?s?\b/i,
  /\bjobs?\b/i,
  /\broles?\b/i,
  /\bpositions?\b/i,
  /\binterviews?\b/i,
  /\bselect(?:ed|ion)\b/i,
  /\bhir(?:e|ed|ing)\b/i,
  /\brecruit\w*/i,
  /\bcandidates?\b/i,
  /\bsalary\b/i,
  /\bstipend\b/i,
  /\bjoining\b/i,
  /\bonboarding\b/i,
  /\b(?:resume|cv)\b/i,
  /\bhr\b/i,
  /\bppo\b/i,
  /\bvacanc(?:y|ies)\b/i,
];

const SAMPLE_CONTENT_PATTERNS = [
  /\bfictional[ \t]+(?:sample|example|offer|message|scenario|job[ \t]+offer)\b/i,
  /\bnot[ \t]+an?[ \t]+(?:actual|real|genuine)[ \t]+(?:job[ \t]+|internship[ \t]+)?offer\b/i,
  /\bfor[ \t]+demonstration[ \t]+(?:purposes?[ \t]+)?only\b/i,
  /\bthis[ \t]+is[ \t]+an?[ \t]+(?:sample|test|fictional|dummy)[ \t]+(?:message|offer|job[ \t]+offer|email|posting)\b/i,
];

// ---------- Fixed text for each check ----------

const CHECK_TEXT = {
  companyName: {
    label: "Company identity",
    passed: "A company name or website was entered in the form, or a company is named in the message.",
    failed: "No company name was entered in the form or found in the message.",
    recommendation:
      "Ask for the registered company name and verify it independently, for example on the company's own website or a government business registry.",
  },
  recruiter: {
    label: "Identifiable recruiter",
    passed: "The message is signed by, or introduces, a named person.",
    failedNone: "The message has no signature and does not name a recruiter.",
    failedGeneric:
      'The message is signed only with a generic signature (for example "HR Team"), which does not identify a person.',
    failedUnclear: "The signature does not clearly identify a person.",
    recommendation:
      "Ask the recruiter for their full name and designation, and confirm with the company that they work there.",
  },
  contactInfo: {
    label: "Contact information",
    passed: "An email address or phone number is given in the message or the form.",
    failed: "No email address or phone number is given in the message or the form.",
    recommendation:
      "Ask for an email address or phone number you can check against the company's own website.",
  },
  website: {
    label: "Company website",
    passed: "A company website is given in the message or the form.",
    failed:
      "No company website is given. Link shorteners and messaging links such as WhatsApp do not count.",
    recommendation:
      "Find the company's website yourself and check the offer through the contact details listed there, not those in the message.",
  },
};

// ---------- Helpers ----------

function findSignature(text) {
  const matches = [...text.matchAll(SIGN_OFF_PATTERN)];
  if (matches.length === 0) return null;

  const last = matches[matches.length - 1];
  const sameLine = (last[1] || "").trim();
  if (sameLine) return sameLine;

  const after = text.slice(last.index + last[0].length);
  const nextLine = after.split(/\r?\n/).find((line) => line.trim() !== "");
  return nextLine ? nextLine.trim() : "";
}

/**
 * "none" | "generic" | "person" | "unclear"
 */
export function classifySignature(text) {
  const signature = findSignature(text);
  if (signature === null || signature === "") return "none";

  // "Priya Sharma, HR Team" -> look at "Priya Sharma"
  const firstPart = signature.split(/[,|–—]|\s-\s/)[0].trim();

  const looksLikeName =
    PERSON_NAME_PATTERN.test(firstPart) &&
    !GENERIC_SIGNATURE_PATTERN.test(firstPart) &&
    !COMPANY_WORD_PATTERN.test(firstPart) &&
    !NOT_A_NAME_WORDS.test(firstPart);

  if (looksLikeName) return "person";
  if (GENERIC_SIGNATURE_PATTERN.test(signature)) return "generic";
  return "unclear";
}

/**
 * True when there is enough recruitment text to judge missing information:
 * at least 25 words and at least 2 different recruitment terms.
 */
export function hasRecruitmentContext(text) {
  if (typeof text !== "string") return false;
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  if (words < MIN_CONTEXT_WORDS) return false;
  const terms = RECRUITMENT_TERMS.filter((pattern) => pattern.test(text)).length;
  return terms >= MIN_RECRUITMENT_TERMS;
}

function hasCompanyIdentity(companyName, text, websiteValid) {
  // A recipient copied from the greeting alone is not employer evidence.
  const greeting = text.match(/^\s*(?:dear|hi|hello)\s+([^,\n!]+)/i);
  const normalize = value => value.toLowerCase().replace(/[.*]/g, "").trim();
  const company = normalize(companyName);
  const recipient = normalize(greeting?.[1] || "");
  if (company && recipient !== company && !recipient.startsWith(company + " ")) return true;
  if (company && text.split(/\r?\n/).some(line =>
    normalize(line.replace(/^company(?: name)?\s*:\s*/i, "")) === company &&
    /^company(?: name)?\s*:/i.test(line))) return true;
  if (websiteValid) return true;
  return COMPANY_SUFFIX_PATTERN.test(text) || COMPANY_LABEL_PATTERN.test(text);
}

function hasContactInfo(text, recruiterEmail) {
  if (parseEmail(recruiterEmail).valid) return true;
  return [...text.matchAll(EMAIL_PATTERN)].length > 0 || PHONE_PATTERN.test(text);
}

function hasWebsite(text, companyWebsite) {
  const field = parseWebsite(companyWebsite);
  if (field.valid && !field.isShortener && !field.isNonWebsite) return true;
  return extractLinks(text).some((link) => !link.isShortener && !link.isNonWebsite);
}

function getStatus(assessed, failedCount) {
  if (!assessed) return "Not Assessed";
  if (failedCount === 0) return "Information Available";
  if (failedCount <= 2) return "Limited Information";
  return "Insufficient Information";
}

// ---------- Public functions ----------

/**
 * Reports which employer details a recruitment message contains, and the
 * transparency penalty (0-35) for what is missing.
 *
 * @param {{ companyName?, jobDescription?, recruiterEmail?, companyWebsite? }} input
 * @returns {{ status, assessed, penalty, checks: {id,label,passed,points,weight,detail}[], recommendations, note }}
 */
export function checkRecruitmentTransparency({
  companyName = "",
  jobDescription = "",
  recruiterEmail = "",
  companyWebsite = "",
} = {}) {
  const text = typeof jobDescription === "string" ? jobDescription : "";
  const company = typeof companyName === "string" ? companyName : "";
  const email = typeof recruiterEmail === "string" ? recruiterEmail : "";
  const website = typeof companyWebsite === "string" ? companyWebsite : "";

  const assessed = hasRecruitmentContext(text);
  const signatureType = classifySignature(text);

  const results = {
    companyName: hasCompanyIdentity(company, text, parseWebsite(website).valid),
    recruiter: signatureType === "person" || MY_NAME_PATTERN.test(text),
    contactInfo: hasContactInfo(text, email),
    website: hasWebsite(text, website),
  };

  const checks = Object.entries(results).map(([id, passed]) => {
    const copy = CHECK_TEXT[id];
    let detail = passed ? copy.passed : copy.failed;

    if (id === "recruiter" && !passed) {
      if (signatureType === "generic") detail = copy.failedGeneric;
      else if (signatureType === "unclear") detail = copy.failedUnclear;
      else detail = copy.failedNone;
    }

    const weight = TRANSPARENCY_WEIGHTS[id];
    return {
      id,
      label: copy.label,
      passed,
      weight,
      points: assessed && !passed ? weight : 0,
      detail,
    };
  });

  const failedChecks = checks.filter((check) => !check.passed);
  const penalty = Math.min(
    MAX_TRANSPARENCY_PENALTY,
    checks.reduce((sum, check) => sum + check.points, 0)
  );

  const recommendations = [
    ...failedChecks.map((check) => CHECK_TEXT[check.id].recommendation),
    ...GENERAL_VERIFICATION_STEPS,
  ];

  return {
    status: getStatus(assessed, failedChecks.length),
    assessed,
    penalty,
    checks,
    recommendations,
    note: assessed ? TRANSPARENCY_NOTE : `${NOT_ASSESSED_NOTE} ${TRANSPARENCY_NOTE}`,
  };
}

/**
 * True when the message explicitly says it is fictional or a sample,
 * e.g. "FICTIONAL SAMPLE — NOT AN ACTUAL OFFER". Informational only.
 */
export function detectSampleContent(text) {
  if (typeof text !== "string" || text.trim() === "") return false;
  return SAMPLE_CONTENT_PATTERNS.some((pattern) => pattern.test(text));
}
