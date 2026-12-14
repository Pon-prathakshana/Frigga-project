/**
 * Checks the request body for POST /api/analyze (strict).
 *
 * Rules:
 * - The body must be a plain JSON object (not an array, string or number).
 * - Only these fields are allowed; any other field is rejected:
 *     jobDescription  required text, not empty, at most 10,000 characters
 *     companyName     optional text, at most 200 characters
 *     jobTitle        optional text, at most 200 characters
 *     recruiterEmail  optional, a valid email address (at most 254 characters)
 *     companyWebsite  optional, a valid http(s) website (at most 200 characters)
 * - Every field must be text: objects, arrays and numbers are rejected.
 * - Control characters (such as the NUL character) are rejected.
 *
 * Returns { isValid, errors, data }, where data holds the cleaned (trimmed) values.
 * recruiterEmail and companyWebsite appear in data only when they were given.
 */

import { parseEmail, parseWebsite } from "./domainUtils.js";

export const MAX_DESCRIPTION_LENGTH = 10000;
export const MAX_FIELD_LENGTH = 200;
export const MAX_EMAIL_LENGTH = 254;
export const MAX_WEBSITE_LENGTH = 200;

export const ALLOWED_FIELDS = [
  "companyName",
  "jobTitle",
  "jobDescription",
  "recruiterEmail",
  "companyWebsite",
];

// Control characters, except tab, new line and carriage return in the description
const CONTROL_CHARACTERS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;
const LINE_BREAKS = /[\r\n\t]/;

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

// Checks an optional single-line text field and returns its trimmed value ("" if missing).
function checkOptionalField(value, fieldName, maxLength, errors) {
  if (value === undefined || value === null) {
    return "";
  }

  if (typeof value !== "string") {
    errors.push(`${fieldName} must be text.`);
    return "";
  }

  const trimmed = value.trim();
  if (CONTROL_CHARACTERS.test(trimmed) || LINE_BREAKS.test(trimmed)) {
    errors.push(`${fieldName} contains characters that are not allowed.`);
  }
  if (trimmed.length > maxLength) {
    errors.push(`${fieldName} must be at most ${maxLength} characters.`);
  }
  return trimmed;
}

export function validateAnalysisInput(body) {
  const errors = [];

  if (body === undefined || body === null) {
    return {
      isValid: false,
      errors: ["jobDescription is required and must be text."],
      data: { companyName: "", jobTitle: "", jobDescription: "" },
    };
  }

  if (!isPlainObject(body)) {
    return {
      isValid: false,
      errors: ["Request body must be a JSON object."],
      data: { companyName: "", jobTitle: "", jobDescription: "" },
    };
  }

  for (const key of Object.keys(body)) {
    if (!ALLOWED_FIELDS.includes(key)) {
      errors.push(`Unexpected field: ${key.slice(0, 50)}`);
    }
  }

  const companyName = checkOptionalField(body.companyName, "companyName", MAX_FIELD_LENGTH, errors);
  const jobTitle = checkOptionalField(body.jobTitle, "jobTitle", MAX_FIELD_LENGTH, errors);
  const recruiterEmail = checkOptionalField(body.recruiterEmail, "recruiterEmail", MAX_EMAIL_LENGTH, errors);
  const companyWebsite = checkOptionalField(body.companyWebsite, "companyWebsite", MAX_WEBSITE_LENGTH, errors);

  if (recruiterEmail && !parseEmail(recruiterEmail).valid) {
    errors.push("recruiterEmail must be a valid email address, for example name@company.com.");
  }
  if (companyWebsite && !parseWebsite(companyWebsite).valid) {
    errors.push("companyWebsite must be a valid website address, for example https://company.com.");
  }

  let jobDescription = "";
  if (typeof body.jobDescription !== "string") {
    errors.push("jobDescription is required and must be text.");
  } else {
    jobDescription = body.jobDescription.trim();

    if (jobDescription.length === 0) {
      errors.push("jobDescription cannot be empty.");
    } else if (jobDescription.length > MAX_DESCRIPTION_LENGTH) {
      errors.push(`jobDescription must be at most ${MAX_DESCRIPTION_LENGTH} characters.`);
    } else if (CONTROL_CHARACTERS.test(jobDescription)) {
      errors.push("jobDescription contains characters that are not allowed.");
    }
  }

  const data = { companyName, jobTitle, jobDescription };
  if (recruiterEmail) data.recruiterEmail = recruiterEmail;
  if (companyWebsite) data.companyWebsite = companyWebsite;

  return { isValid: errors.length === 0, errors, data };
}
