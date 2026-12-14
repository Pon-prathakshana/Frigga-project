/**
 * Client-side checks for the optional sender fields on the Analyze form.
 * The backend repeats these checks; this only gives faster feedback.
 * Nothing is fetched or visited.
 *
 * Each function returns an error message, or "" when the value is fine
 * (an empty value is fine because both fields are optional).
 */

export const MAX_EMAIL_LENGTH = 254;
export const MAX_WEBSITE_LENGTH = 200;

const LABEL = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i;

function isValidDomain(domain) {
  const labels = domain.split(".");
  if (labels.length < 2 || !labels.every((label) => LABEL.test(label))) return false;
  return /^[a-z]{2,}$/i.test(labels[labels.length - 1]);
}

export function validateRecruiterEmail(value) {
  const email = (value || "").trim();
  if (!email) return "";
  if (email.length > MAX_EMAIL_LENGTH) {
    return `The recruiter email must be at most ${MAX_EMAIL_LENGTH} characters.`;
  }

  const match = /^([^\s@]{1,64})@([^\s@]+)$/.exec(email);
  if (!match || /^\.|\.\.|\.$/.test(match[1]) || !isValidDomain(match[2])) {
    return "Enter a valid email address, for example name@company.com.";
  }
  return "";
}

export function validateCompanyWebsite(value) {
  const website = (value || "").trim();
  if (!website) return "";
  if (website.length > MAX_WEBSITE_LENGTH) {
    return `The website must be at most ${MAX_WEBSITE_LENGTH} characters.`;
  }
  if (/\s/.test(website)) {
    return "Enter a valid website address, for example https://company.com.";
  }

  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(website) ? website : `https://${website}`;
  try {
    const url = new URL(withScheme);
    const isIp = /^\d{1,3}(?:\.\d{1,3}){3}$/.test(url.hostname);
    if ((url.protocol === "http:" || url.protocol === "https:") && (isIp || isValidDomain(url.hostname))) {
      return "";
    }
  } catch {
    // fall through to the error below
  }
  return "Enter a valid website address, for example https://company.com.";
}
