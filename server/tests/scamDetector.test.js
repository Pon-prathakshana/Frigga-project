// Tests for the rule-based scam detector.
// Run from the server folder with:  npm test
import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  analyzeJobOffer,
  getRiskLevel,
  isNegated,
  RULES,
  MAX_SCORE,
  DISCLAIMER,
} from "../utils/scamDetector.js";

// Small helper: returns just the rule names from a result, to keep asserts short.
const ruleNames = (result) => result.warnings.map((w) => w.rule);

describe("analyzeJobOffer - legitimate offer", () => {
  const text =
    "We are pleased to offer you a Software Engineering Internship at Acme Corp. " +
    "You will receive a monthly stipend of 15000 INR. " +
    "The selection process includes two interview rounds: a technical interview and an HR interview. " +
    "Please reply to our official email hr@acme.com with your updated resume.";

  it("gives score 0, Low Risk and no warnings", () => {
    const result = analyzeJobOffer(text);
    assert.equal(result.score, 0);
    assert.equal(result.riskLevel, "Low Risk");
    assert.deepEqual(result.warnings, []);
  });

  it("still returns general recommendations", () => {
    const result = analyzeJobOffer(text);
    assert.ok(Array.isArray(result.recommendations));
    assert.ok(result.recommendations.length > 0);
  });

  it("includes the disclaimer saying it cannot confirm fraud", () => {
    const result = analyzeJobOffer(text);
    assert.equal(result.disclaimer, DISCLAIMER);
    assert.match(result.disclaimer, /cannot confirm/i);
    assert.match(result.disclaimer, /fraud/i);
  });
});

describe("analyzeJobOffer - suspicious offer (fee + OTP)", () => {
  const text =
    "Congratulations! You are selected. " +
    "Pay the registration fee of Rs 2000 and share your OTP to complete onboarding.";

  it("flags exactly the fee rule and the OTP rule", () => {
    const result = analyzeJobOffer(text);
    assert.deepEqual(ruleNames(result), [
      "Upfront fees or deposits",
      "Request for OTP, password or PIN",
    ]);
  });

  it("scores 70 (35 + 35) and is High Risk", () => {
    const result = analyzeJobOffer(text);
    assert.equal(result.score, 70);
    assert.equal(result.riskLevel, "High Risk");
  });

  it("reports the matched phrases from the text", () => {
    const [fee, otp] = analyzeJobOffer(text).warnings;
    assert.equal(fee.matchedPhrase, "registration fee");
    assert.equal(fee.points, 35);
    assert.equal(otp.matchedPhrase, "share your OTP");
    assert.equal(otp.points, 35);
  });

  it("each warning has an explanation and recommendation", () => {
    const result = analyzeJobOffer(text);
    for (const warning of result.warnings) {
      assert.equal(typeof warning.explanation, "string");
      assert.ok(warning.explanation.length > 0);
      assert.equal(typeof warning.recommendation, "string");
      // The rule's own advice is added to the recommendations list.
      assert.ok(result.recommendations.includes(warning.recommendation));
    }
  });
});

describe("analyzeJobOffer - moderate risk", () => {
  it("'No interview required' + 'guaranteed job' scores 35, Moderate Risk", () => {
    const result = analyzeJobOffer(
      "No interview required. You will get a guaranteed job with our partner company."
    );
    assert.deepEqual(ruleNames(result), ["No interview required", "Guaranteed job selection"]);
    assert.equal(result.warnings[0].matchedPhrase, "No interview required");
    assert.equal(result.warnings[1].matchedPhrase, "guaranteed job");
    assert.equal(result.score, 35);
    assert.equal(result.riskLevel, "Moderate Risk");
  });
});

describe("analyzeJobOffer - duplicate keywords", () => {
  it("counts a repeated phrase only once", () => {
    const result = analyzeJobOffer(
      "Registration fee required. Please pay the registration fee. The registration fee must be paid."
    );
    assert.equal(result.warnings.length, 1);
    assert.equal(result.warnings[0].rule, "Upfront fees or deposits");
    // The first match is reported, with its original casing.
    assert.equal(result.warnings[0].matchedPhrase, "Registration fee");
    assert.equal(result.score, 35);
  });
});

describe("analyzeJobOffer - negative statements", () => {
  it("ignores 'We never charge registration fees.'", () => {
    const result = analyzeJobOffer("We never charge registration fees.");
    assert.deepEqual(result.warnings, []);
    assert.equal(result.score, 0);
  });

  it("ignores 'Never share your OTP with anyone.'", () => {
    const result = analyzeJobOffer("Never share your OTP with anyone.");
    assert.deepEqual(result.warnings, []);
    assert.equal(result.score, 0);
  });

  it("ignores both negated sentences together", () => {
    const result = analyzeJobOffer(
      "We never charge registration fees. Never share your OTP with anyone."
    );
    assert.equal(result.score, 0);
    assert.equal(result.riskLevel, "Low Risk");
  });

  it("still flags a real request after a negated sentence", () => {
    const result = analyzeJobOffer("We never charge hidden costs. Please pay the registration fee.");
    assert.deepEqual(ruleNames(result), ["Upfront fees or deposits"]);
    assert.equal(result.warnings[0].matchedPhrase, "registration fee");
    assert.equal(result.score, 35);
  });

  it("skips the negated mention but flags a later real one of the same rule", () => {
    const result = analyzeJobOffer(
      "We never charge registration fees. Please pay the registration fee."
    );
    assert.equal(result.warnings.length, 1);
    // "registration fees" (negated) is skipped; "registration fee" (real) is reported.
    assert.equal(result.warnings[0].matchedPhrase, "registration fee");
    assert.equal(result.score, 35);
  });
});

describe("isNegated", () => {
  it("returns true when a negation word comes just before the match", () => {
    const text = "We never charge registration fees";
    assert.equal(isNegated(text, text.indexOf("registration")), true);
  });

  it("does not look past a comma into the previous clause", () => {
    const text = "Do not delay, pay the registration fee";
    assert.equal(isNegated(text, text.indexOf("registration")), false);
  });

  it("does not look past a full stop into the previous sentence", () => {
    const text = "We never lie. Pay the registration fee";
    assert.equal(isNegated(text, text.indexOf("registration")), false);
  });
});

describe("analyzeJobOffer - maximum score", () => {
  // One sentence per rule, so no negation leaks between them.
  const text =
    "Pay the registration fee today. " + // upfront fees + urgency ("pay ... today")
    "Share your OTP to verify. " + // OTP / password / PIN
    "No interview required. " + // no interview
    "Guaranteed job for everyone. " + // guaranteed selection
    "Guaranteed income every month. " + // unrealistic income
    "Contact us only on WhatsApp. " + // WhatsApp-only
    "You must buy a laptop from our approved vendor."; // vendor purchase

  it("triggers all 8 rules", () => {
    const result = analyzeJobOffer(text);
    assert.equal(result.warnings.length, 8);
    assert.deepEqual(ruleNames(result), RULES.map((rule) => rule.name));
  });

  it("caps the score at exactly 100 (raw total is 165)", () => {
    const result = analyzeJobOffer(text);
    const rawTotal = result.warnings.reduce((sum, w) => sum + w.points, 0);
    assert.equal(rawTotal, 165);
    assert.equal(result.score, 100);
    assert.equal(result.score, MAX_SCORE);
    assert.equal(result.riskLevel, "High Risk");
  });
});

describe("analyzeJobOffer - each rule on its own", () => {
  // [text, expected rule name, expected points, expected matched phrase]
  const cases = [
    ["A refundable security deposit of Rs 5000 is needed.", "Upfront fees or deposits", 35, "security deposit"],
    ["Send us your bank PIN for salary setup.", "Request for OTP, password or PIN", 35, "Send us your bank PIN"],
    ["Selection without any interview.", "No interview required", 20, "without any interview"],
    ["100% selection for all applicants.", "Guaranteed job selection", 15, "100% selection"],
    ["Act now, limited slots available.", "Urgent payment or pressure to act", 15, "Act now"],
    ["Earn ₹5,000 per day from home.", "Unrealistic guaranteed income", 15, "Earn ₹5,000 per day"],
    ["WhatsApp us at 98765 43210.", "WhatsApp-only recruitment", 10, "WhatsApp us"],
    [
      "Purchase the starter kit from our partner store.",
      "Required purchase from a specific vendor",
      20,
      "Purchase the starter kit from our partner store",
    ],
  ];

  for (const [text, ruleName, points, phrase] of cases) {
    it(`detects "${ruleName}" (${points} points)`, () => {
      const result = analyzeJobOffer(text);
      assert.equal(result.warnings.length, 1);
      assert.equal(result.warnings[0].rule, ruleName);
      assert.equal(result.warnings[0].points, points);
      assert.equal(result.warnings[0].matchedPhrase, phrase);
      assert.equal(result.score, points);
    });
  }

  it("does not treat a postal 'pin code' as a banking PIN", () => {
    const result = analyzeJobOffer("Please enter your pin code and city.");
    assert.equal(result.score, 0);
  });
});

describe("analyzeJobOffer - case-insensitive matching", () => {
  it("detects upper and mixed case phrases and keeps the original casing", () => {
    const result = analyzeJobOffer("REGISTRATION FEE is needed. ShArE yOuR oTp.");
    assert.deepEqual(ruleNames(result), [
      "Upfront fees or deposits",
      "Request for OTP, password or PIN",
    ]);
    assert.equal(result.warnings[0].matchedPhrase, "REGISTRATION FEE");
    assert.equal(result.warnings[1].matchedPhrase, "ShArE yOuR oTp");
    assert.equal(result.score, 70);
  });
});

describe("getRiskLevel - boundaries", () => {
  it("0-29 is Low Risk", () => {
    assert.equal(getRiskLevel(0), "Low Risk");
    assert.equal(getRiskLevel(29), "Low Risk");
  });

  it("30-59 is Moderate Risk", () => {
    assert.equal(getRiskLevel(30), "Moderate Risk");
    assert.equal(getRiskLevel(59), "Moderate Risk");
  });

  it("60-100 is High Risk", () => {
    assert.equal(getRiskLevel(60), "High Risk");
    assert.equal(getRiskLevel(100), "High Risk");
  });
});

describe("analyzeJobOffer - empty input", () => {
  for (const input of ["", "   ", undefined, null, 123]) {
    it(`returns score 0 without crashing for ${JSON.stringify(input)}`, () => {
      const result = analyzeJobOffer(input);
      assert.equal(result.score, 0);
      assert.equal(result.riskLevel, "Low Risk");
      assert.deepEqual(result.warnings, []);
      assert.equal(result.disclaimer, DISCLAIMER);
    });
  }
});
