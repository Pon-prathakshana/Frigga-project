import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  analyzeJobOffer,
  analyzeSuspiciousContent,
  isAdvisoryContext,
  isNegated,
  ADDITIONAL_RULES,
  SPECIAL_RULES,
} from "../utils/scamDetector.js";

const names = (result) => result.warnings.map((warning) => warning.rule);
const counted = (result) => result.warnings.filter((warning) => warning.counted).map((w) => w.rule);
const ruleName = (id) =>
  (ADDITIONAL_RULES.find((rule) => rule.id === id) || SPECIAL_RULES[id]).name;

describe("Negation with contrasting clauses", () => {
  it('"We never charge fees but pay a registration fee." is flagged', () => {
    const text = "We never charge fees but pay a registration fee.";
    assert.equal(analyzeJobOffer(text).score, 35);
    assert.equal(analyzeSuspiciousContent(text).score, 35);
    assert.deepEqual(names(analyzeJobOffer(text)), ["Upfront fees or deposits"]);
  });

  it('"Do not share your OTP but send your password." is flagged', () => {
    const text = "Do not share your OTP but send your password.";
    const result = analyzeSuspiciousContent(text);
    assert.equal(result.score, 35);
    assert.equal(result.warnings[0].matchedPhrase, "send your password");
  });

  it("other contrast words also start a new clause", () => {
    for (const text of [
      "No fees are charged, however pay the registration fee today.",
      "We do not ask for money although a registration fee is needed.",
      "There are no charges except a registration fee of Rs 500.",
    ]) {
      assert.ok(names(analyzeSuspiciousContent(text)).includes("Upfront fees or deposits"), text);
    }
  });

  it("a plain negation is still ignored", () => {
    assert.equal(analyzeSuspiciousContent("Do not share your OTP with anyone.").score, 0);
    assert.equal(analyzeSuspiciousContent("We never charge a registration fee.").score, 0);
  });

  it("isNegated stops at a contrast word", () => {
    const text = "We never charge fees but pay a registration fee.";
    assert.equal(isNegated(text, text.indexOf("registration")), false);
    assert.equal(isNegated(text, text.indexOf("fees")), true);
  });
});

describe("Safety advice and educational text", () => {
  for (const text of [
    "Scammers often ask for a registration fee.",
    "Beware of fake recruiters asking you to share your OTP.",
    "Fraudsters may ask you to install AnyDesk on your phone.",
    "Asking you to pay via UPI is a common scam.",
    "Be careful of anyone who asks you to send your Aadhaar and PAN to confirm selection.",
  ]) {
    it(`does not flag: "${text}"`, () => {
      assert.equal(analyzeSuspiciousContent(text).score, 0);
    });
  }

  it("a bare 'Warning:' does not hide a real request", () => {
    assert.ok(analyzeSuspiciousContent("Warning: pay the registration fee today.").score > 0);
  });

  it("advice in one sentence does not hide a request in the next", () => {
    const text = "Scammers ask for fees. Please pay the registration fee of Rs 999.";
    assert.equal(analyzeSuspiciousContent(text).score, 35);
  });

  it("isAdvisoryContext looks at the clause around the match", () => {
    const text = "Beware of fake recruiters asking for your OTP.";
    const start = text.indexOf("OTP");
    assert.equal(isAdvisoryContext(text, start, start + 3), true);
  });
});

describe("Rule 9: UPI, QR code, gift card or cryptocurrency payments", () => {
  for (const text of [
    "Pay ₹999 via UPI to confirm your seat.",
    "Transfer Rs. 1,500/- through PhonePe to this number.",
    "Scan the QR code and pay the fee.",
    "Send the deposit using Google Pay.",
    "Please buy an Amazon gift card worth INR 2000.",
    "Pay the security amount in USDT.",
  ]) {
    it(`flags: "${text}"`, () => {
      assert.ok(names(analyzeSuspiciousContent(text)).includes(ruleName("payment-method")));
    });
  }

  for (const text of [
    "Your salary is credited by bank transfer every month.",
    "We pay your stipend via UPI on the 1st of every month.",
    "UPI fraud is common, so stay alert.",
  ]) {
    it(`does not flag: "${text}"`, () => {
      assert.ok(!names(analyzeSuspiciousContent(text)).includes(ruleName("payment-method")));
    });
  }
});

describe("Rule 10: premature identity or bank document requests", () => {
  for (const text of [
    "Send your Aadhaar and PAN to confirm your selection.",
    "Share your bank account details and IFSC code to register.",
    "Upload a copy of your passport before the interview.",
    "Kindly WhatsApp your debit card number for salary setup.",
  ]) {
    it(`flags: "${text}"`, () => {
      assert.ok(names(analyzeSuspiciousContent(text)).includes(ruleName("identity-documents")));
    });
  }

  for (const text of [
    "On your joining day, please submit your PAN card and bank account details for payroll.",
    "After you accept the offer, HR will ask you to upload your Aadhaar card on the onboarding portal.",
    "Never share your bank account details with unknown callers.",
  ]) {
    it(`does not flag: "${text}"`, () => {
      assert.ok(!names(analyzeSuspiciousContent(text)).includes(ruleName("identity-documents")));
    });
  }
});

describe("Rule 11: disguised or refundable charges", () => {
  for (const text of [
    "A refundable training charge of Rs 2,500 is payable.",
    "Pay a laptop deposit before dispatch.",
    "ID card charges of ₹350 apply.",
    "Pay Rs 1,500 for background verification.",
    "Deposit ₹2,000 (fully refundable) to proceed.",
  ]) {
    it(`flags: "${text}"`, () => {
      const result = analyzeSuspiciousContent(text);
      assert.ok(
        names(result).includes(ruleName("disguised-fees")) || names(result).includes("Upfront fees or deposits"),
        text
      );
      assert.ok(result.score >= 35, text);
    });
  }

  it("does not flag: the company bears all training costs", () => {
    assert.equal(analyzeSuspiciousContent("The company bears all training costs.").score, 0);
  });
});

describe("Rule 12: suspicious or misleading links", () => {
  for (const [text, companyName] of [
    ["Apply here: https://bit.ly/3abcXYZ", ""],
    ["Register at http://192.168.10.5/apply", ""],
    ["Login at https://xn--acm-9la.com/careers", ""],
    ["Visit https://acme.com@careers-portal.xyz/form", ""],
    ["Fill the form at https://acme.jobs-portal.xyz/apply", "Acme Technologies"],
  ]) {
    it(`flags: "${text}"`, () => {
      const result = analyzeSuspiciousContent(text, { companyName });
      assert.ok(names(result).includes(ruleName("suspicious-links")), text);
      assert.equal(result.score, 15);
    });
  }

  for (const [text, companyName] of [
    ["Read more at https://www.acme.com/careers", "Acme Technologies"],
    ["Apply on https://careers.acme.co.in/jobs/123", "Acme"],
    ["Our office site is example-company.xyz", ""],
  ]) {
    it(`does not flag: "${text}"`, () => {
      assert.equal(analyzeSuspiciousContent(text, { companyName }).score, 0);
    });
  }
});

describe("Rule 13: remote-access applications", () => {
  for (const text of [
    "Install AnyDesk so our HR can verify your documents.",
    "Please download TeamViewer QuickSupport for the onboarding.",
    "Share your AnyDesk code with the recruiter.",
  ]) {
    it(`flags: "${text}"`, () => {
      assert.ok(names(analyzeSuspiciousContent(text)).includes(ruleName("remote-access")));
    });
  }

  it("does not flag: never install AnyDesk at a stranger's request", () => {
    assert.equal(analyzeSuspiciousContent("Never install AnyDesk at a stranger's request.").score, 0);
  });
});

describe("Rule 14: unrealistic earnings for minimal work", () => {
  for (const text of [
    "Earn ₹3,000 daily working only 1 hour.",
    "Make Rs 50,000 per week by liking YouTube videos.",
    "Simple typing tasks, earn Rs 25k every month.",
  ]) {
    it(`flags: "${text}"`, () => {
      assert.ok(names(analyzeSuspiciousContent(text)).includes(ruleName("minimal-work-earnings")));
    });
  }

  for (const text of [
    "The stipend is ₹15,000 per month.",
    "CTC: 6 LPA. Working hours are 40 hours per week.",
    "Interns earn a stipend of Rs 20,000 per month after a two-round interview.",
  ]) {
    it(`does not flag: "${text}"`, () => {
      assert.equal(analyzeSuspiciousContent(text).score, 0);
    });
  }
});

describe("Overlapping indicators are counted once", () => {
  it("a fee paid via UPI counts 35, not 65", () => {
    const result = analyzeSuspiciousContent("Pay the ₹500 registration fee via UPI.");
    assert.equal(result.score, 35);
    assert.deepEqual(counted(result), ["Upfront fees or deposits"]);

    const upi = result.warnings.find((warning) => warning.rule === ruleName("payment-method"));
    assert.equal(upi.counted, false);
    assert.equal(upi.points, 0);
    assert.equal(upi.countedUnder, "Upfront fees or deposits");
  });

  it("guaranteed income and minimal-work earnings count once (the higher, 20)", () => {
    const result = analyzeSuspiciousContent(
      "Guaranteed income! Earn ₹5,000 per day from home."
    );
    assert.equal(result.score, 20);
    assert.equal(counted(result).length, 1);
  });

  it("a repeated phrase is listed once", () => {
    const result = analyzeSuspiciousContent("Install AnyDesk. Install AnyDesk now. Install AnyDesk!");
    assert.equal(result.warnings.length, 1);
  });

  it("separate groups still add up and are capped at 100", () => {
    const result = analyzeSuspiciousContent(
      "Pay the registration fee. Share your OTP. Install AnyDesk. Send your Aadhaar and PAN to confirm selection. No interview required."
    );
    assert.equal(result.score, 100); // 35 + 35 + 30 + 25 + 20 = 145, capped
  });
});

describe("Legitimate and fraudulent messages", () => {
  it("a legitimate offer with salary, onboarding and safety text scores 0", () => {
    const text = `Dear Asha,
We are pleased to offer you the Data Analyst Intern role at Northwind Analytics Pvt Ltd after your two interview rounds.
The stipend is ₹18,000 per month, credited to your bank account. On your joining day, please bring your PAN card and Aadhaar for payroll.
Note: we never charge any fee. Scammers sometimes ask candidates to pay via UPI; please report such messages.
Regards,
Rahul Mehta`;
    const result = analyzeSuspiciousContent(text);
    assert.equal(result.score, 0, JSON.stringify(result.warnings));
  });

  it("a fraudulent task-scam message scores high", () => {
    const text =
      "Congratulations! Earn ₹4,000 daily by rating hotels, just 30 minutes a day. To activate, pay a refundable deposit of Rs 1,999 via UPI and install AnyDesk for verification.";
    const result = analyzeSuspiciousContent(text);
    assert.ok(result.score >= 60, String(result.score));
  });

  it("returns the disclaimer and general recommendations", () => {
    const result = analyzeSuspiciousContent("");
    assert.equal(result.score, 0);
    assert.match(result.disclaimer, /cannot confirm/i);
    assert.equal(result.recommendations.length, 2);
  });
});

describe("Extra findings from sender analysis", () => {
  it("a domain-mismatch finding adds 20 points", () => {
    const result = analyzeSuspiciousContent("Hello", {
      extraFindings: [{ ruleId: "domain-mismatch", detail: "x" }],
    });
    assert.equal(result.score, 20);
    assert.equal(result.warnings[0].matchedPhrase, "");
  });

  it("an unknown finding id is ignored", () => {
    assert.equal(analyzeSuspiciousContent("Hello", { extraFindings: [{ ruleId: "nope" }] }).score, 0);
  });
});
