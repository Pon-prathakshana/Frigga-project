// Safe error logging.
//
// Error objects can contain user input (for example a Mongoose validation
// message that repeats a value) or a database connection string with a
// password. We therefore log only:
//   - where it happened (context)
//   - the error's name and code
//   - its message with emails, URLs, numbers and credentials masked
// Never the stack trace, the request body or the full error object.

import { redactText } from "./redactSensitive.js";

const MAX_MESSAGE_LENGTH = 200;

/**
 * Masks credentials in connection strings: "mongodb://user:pass@host" -> "mongodb://[REDACTED]@host"
 */
function maskCredentials(text) {
  return text.replace(/([a-z][a-z0-9+.-]*:\/\/)[^@\s/]+@/gi, "$1[REDACTED]@");
}

/**
 * Builds the single log line (exported for tests).
 */
export function formatError(context, error) {
  const name = error?.name || "Error";
  const code = error?.code !== undefined ? ` (code ${String(error.code).slice(0, 20)})` : "";
  const rawMessage = typeof error?.message === "string" ? error.message : "";
  const message = redactText(maskCredentials(rawMessage)).slice(0, MAX_MESSAGE_LENGTH);

  return `${context}: ${name}${code}${message ? ` - ${message}` : ""}`;
}

export function logError(context, error) {
  console.error(formatError(context, error));
}
