/**
 * Checks the request body for POST /api/analyze.
 *
 * Rules:
 * - jobDescription: required text, not empty, at most 10,000 characters
 * - companyName, jobTitle: optional text, at most 200 characters each
 *
 * Returns { isValid, errors, data }, where data holds the cleaned (trimmed) values.
 */

export const MAX_DESCRIPTION_LENGTH = 10000;
export const MAX_FIELD_LENGTH = 200;

// Checks an optional text field and returns its trimmed value ("" if missing).
function checkOptionalField(value, fieldName, errors) {
  if (value === undefined || value === null) {
    return "";
  }

  if (typeof value !== "string") {
    errors.push(`${fieldName} must be text.`);
    return "";
  }

  const trimmed = value.trim();
  if (trimmed.length > MAX_FIELD_LENGTH) {
    errors.push(`${fieldName} must be at most ${MAX_FIELD_LENGTH} characters.`);
  }
  return trimmed;
}

export function validateAnalysisInput(body) {
  const errors = [];
  const input = body && typeof body === "object" ? body : {};

  const companyName = checkOptionalField(input.companyName, "companyName", errors);
  const jobTitle = checkOptionalField(input.jobTitle, "jobTitle", errors);

  let jobDescription = "";
  if (typeof input.jobDescription !== "string") {
    errors.push("jobDescription is required and must be text.");
  } else {
    jobDescription = input.jobDescription.trim();

    if (jobDescription.length === 0) {
      errors.push("jobDescription cannot be empty.");
    } else if (jobDescription.length > MAX_DESCRIPTION_LENGTH) {
      errors.push(`jobDescription must be at most ${MAX_DESCRIPTION_LENGTH} characters.`);
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
    data: { companyName, jobTitle, jobDescription },
  };
}
