/**
 * Masks sensitive values before anything is saved to the database.
 *
 * We replace with "[REDACTED]":
 * - email addresses
 * - web addresses (URLs)
 * - values written after OTP / password / PIN / CVV (e.g. "OTP: 482913", "password is abc123")
 * - long numbers such as phone numbers, OTPs, PINs or account numbers
 *   (4 or more digits, which may be split by spaces or dashes)
 */

export const REDACTED = "[REDACTED]";

const EMAIL_PATTERN = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;
const URL_PATTERN = /\b(?:https?:\/\/|www\.)\S+/gi;
const SECRET_VALUE_PATTERN = /\b(otp|password|passcode|pin|cvv)(\s*(?::|=|is)\s*)\S+/gi;
const LONG_NUMBER_PATTERN = /\+?\d(?:[\s-]?\d){3,}/g;

export function redactText(text) {
  if (typeof text !== "string") {
    return "";
  }

  return text
    .replace(EMAIL_PATTERN, REDACTED)
    .replace(URL_PATTERN, REDACTED)
    .replace(SECRET_VALUE_PATTERN, `$1$2${REDACTED}`)
    .replace(LONG_NUMBER_PATTERN, REDACTED);
}

/**
 * Returns a copy of the warnings with each matched phrase redacted.
 */
export function redactWarnings(warnings) {
  return warnings.map((warning) => ({
    ...warning,
    matchedPhrase: redactText(warning.matchedPhrase),
  }));
}
