// Tests for masking sensitive values before saving.
import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { redactText, redactWarnings, REDACTED } from "../utils/redactSensitive.js";

describe("redactText", () => {
  it("masks email addresses", () => {
    assert.equal(redactText("Write to hr.team@fake-jobs.com now"), `Write to ${REDACTED} now`);
  });

  it("masks web addresses", () => {
    assert.equal(redactText("Pay at https://pay.example.com/abc"), `Pay at ${REDACTED}`);
    assert.equal(redactText("Visit www.example.com today"), `Visit ${REDACTED} today`);
  });

  it("masks phone numbers, including spaced and +country formats", () => {
    assert.equal(redactText("WhatsApp us at 98765 43210"), `WhatsApp us at ${REDACTED}`);
    assert.equal(redactText("Call +91-98765-43210"), `Call ${REDACTED}`);
  });

  it("masks values written after OTP, password, PIN or CVV", () => {
    assert.equal(redactText("OTP: 4829"), `OTP: ${REDACTED}`);
    assert.equal(redactText("password is hunter2"), `password is ${REDACTED}`);
    assert.equal(redactText("PIN=12"), `PIN=${REDACTED}`);
  });

  it("leaves normal phrases unchanged", () => {
    assert.equal(redactText("share your OTP"), "share your OTP");
    assert.equal(redactText("registration fee"), "registration fee");
    assert.equal(redactText("earn ₹500 per day"), "earn ₹500 per day");
  });

  it("returns an empty string for non-text input", () => {
    assert.equal(redactText(undefined), "");
    assert.equal(redactText(null), "");
  });
});

describe("redactWarnings", () => {
  it("redacts only matchedPhrase and keeps the other fields", () => {
    const warnings = [
      { rule: "Upfront fees or deposits", matchedPhrase: "pay Rs 1500 to confirm", points: 35 },
    ];
    const result = redactWarnings(warnings);

    assert.deepEqual(result, [
      { rule: "Upfront fees or deposits", matchedPhrase: `pay Rs ${REDACTED} to confirm`, points: 35 },
    ]);
    // The original array is not changed
    assert.equal(warnings[0].matchedPhrase, "pay Rs 1500 to confirm");
  });
});
