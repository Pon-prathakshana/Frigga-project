// Tests for splitting the submitted text into plain and highlighted parts.
// Run from the client folder with:  npm test
import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { splitTextByPhrases } from "../src/utils/highlightText.js";

const fee = { rule: "Upfront fees or deposits", matchedPhrase: "registration fee", points: 35 };
const urgency = {
  rule: "Urgent payment or pressure to act",
  matchedPhrase: "pay the registration fee of Rs 1,999 immediately",
  points: 15,
};
const otp = { rule: "Request for OTP, password or PIN", matchedPhrase: "share your OTP", points: 35 };

// Joining every part must give back the exact original text
const joinParts = (parts) => parts.map((part) => part.text).join("");

describe("splitTextByPhrases", () => {
  it("returns no parts for empty text", () => {
    assert.deepEqual(splitTextByPhrases("", [fee]), []);
    assert.deepEqual(splitTextByPhrases(undefined, [fee]), []);
  });

  it("returns the whole text as one plain part when nothing matches", () => {
    const parts = splitTextByPhrases("A normal internship offer.", [fee]);
    assert.deepEqual(parts, [{ text: "A normal internship offer.", warnings: [] }]);
  });

  it("highlights a matched phrase and keeps the text around it", () => {
    const parts = splitTextByPhrases("Please pay the registration fee now.", [fee]);

    assert.deepEqual(parts.map((part) => part.text), ["Please pay the ", "registration fee", " now."]);
    assert.deepEqual(parts[1].warnings, [fee]);
    assert.deepEqual(parts[0].warnings, []);
  });

  it("matches case-insensitively but keeps the original casing", () => {
    const parts = splitTextByPhrases("REGISTRATION FEE is due.", [fee]);
    assert.equal(parts[0].text, "REGISTRATION FEE");
    assert.deepEqual(parts[0].warnings, [fee]);
  });

  it("highlights every occurrence of a phrase", () => {
    const parts = splitTextByPhrases("registration fee, then another registration fee", [fee]);
    const highlighted = parts.filter((part) => part.warnings.length > 0);
    assert.equal(highlighted.length, 2);
  });

  it("merges overlapping phrases into one highlight listing both rules", () => {
    const text = "To confirm, pay the registration fee of Rs 1,999 immediately.";
    const parts = splitTextByPhrases(text, [fee, urgency]);
    const highlighted = parts.filter((part) => part.warnings.length > 0);

    assert.equal(highlighted.length, 1);
    assert.equal(highlighted[0].text, "pay the registration fee of Rs 1,999 immediately");
    assert.deepEqual(
      highlighted[0].warnings.map((warning) => warning.rule).sort(),
      [fee.rule, urgency.rule].sort()
    );
  });

  it("keeps separate, non-overlapping phrases separate", () => {
    const parts = splitTextByPhrases("Pay the registration fee. Then share your OTP.", [fee, otp]);
    const highlighted = parts.filter((part) => part.warnings.length > 0);
    assert.deepEqual(highlighted.map((part) => part.text), ["registration fee", "share your OTP"]);
  });

  it("never changes the text: line breaks, spaces and HTML-like text stay as written", () => {
    const text = "Dear  Candidate,\n\n<b>Pay</b> the registration fee\ttoday.\n";
    const parts = splitTextByPhrases(text, [fee]);

    assert.equal(joinParts(parts), text);
    // "<b>" is plain text in a part; React renders it as text, not HTML
    assert.ok(parts[0].text.includes("<b>Pay</b>"));
  });

  it("ignores warnings without a matched phrase", () => {
    const parts = splitTextByPhrases("Some text", [{ rule: "Empty", matchedPhrase: "" }]);
    assert.deepEqual(parts, [{ text: "Some text", warnings: [] }]);
  });
});
