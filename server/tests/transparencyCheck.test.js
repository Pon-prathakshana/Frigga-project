import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  checkRecruitmentTransparency,
  classifySignature,
  detectSampleContent,
  TRANSPARENCY_NOTE,
  TRANSPARENCY_STATUSES,
} from "../utils/transparencyCheck.js";
import { analyzeJobOffer } from "../utils/scamDetector.js";

const [AVAILABLE, LIMITED, INSUFFICIENT] = TRANSPARENCY_STATUSES;

// Helper: { companyName: true, signature: false, ... }
function checkResults(result) {
  return Object.fromEntries(result.checks.map((check) => [check.id, check.passed]));
}

// The case that scored 0/100 in manual testing: no company, generic HR
// signature, no official contact, a conditional PPO. All fictional.
const PPO_OFFER = `Dear Candidate,

Congratulations! You have been selected for our Software Development Internship.

This is a hybrid internship with 3 days in the office each week. The internship lasts six months with a monthly stipend.
Based on your performance, you may be considered for a pre-placement offer (PPO) at the end of the internship.

Please confirm your acceptance by replying to this message.

Regards,
HR Team`;

const ORDINARY_OFFER = `Hello Arjun,

Thank you for interviewing with Acme Technologies Pvt Ltd. We are pleased to offer you the Frontend Developer Intern role.
Two interview rounds have been completed. Details of the stipend are in the attached letter.
You can read more about the team at https://www.acmetech.example.com/careers.

For any questions, write to priya.sharma@acmetech.com or call +91 98765 43210.

Best regards,
Priya Sharma
Talent Acquisition, Acme Technologies Pvt Ltd`;

// Fictional high-risk offer (same content as the client's demo sample)
const HIGH_RISK_OFFER = `Dear Candidate,

Congratulations! You have been shortlisted for the position of Remote Data Entry Intern at BrightFuture Global Solutions.

No interview required. This is a guaranteed job with 100% selection for all shortlisted candidates. Earn ₹5,000 per day from home by working just 2 hours daily.

To confirm your seat, pay the registration fee of Rs 1,999 immediately. Only 3 seats left, so act now!

You must purchase the work laptop from our approved vendor before your first day. For salary account verification, kindly share your OTP with our HR team once you receive it.

For any questions, contact us only on WhatsApp.

Regards,
HR Team
BrightFuture Global Solutions

FICTIONAL SAMPLE — NOT AN ACTUAL OFFER`;

describe("Recruitment Transparency Check: the fictional PPO internship", () => {
  it("still scores 0 / Low Risk with no warnings", () => {
    const result = analyzeJobOffer(PPO_OFFER);
    assert.equal(result.score, 0);
    assert.equal(result.riskLevel, "Low Risk");
    assert.equal(result.warnings.length, 0);
  });

  it("reports Insufficient Information with all four checks failing (penalty 35)", () => {
    const result = checkRecruitmentTransparency({ companyName: "", jobDescription: PPO_OFFER });

    assert.equal(result.status, INSUFFICIENT);
    assert.equal(result.assessed, true);
    assert.equal(result.penalty, 35);
    assert.deepEqual(checkResults(result), {
      companyName: false,
      recruiter: false,
      contactInfo: false,
      website: false,
    });
  });

  it("explains that the signature is generic", () => {
    const result = checkRecruitmentTransparency({ jobDescription: PPO_OFFER });
    const recruiter = result.checks.find((check) => check.id === "recruiter");
    assert.match(recruiter.detail, /generic signature/i);
  });

  it("gives one verification step per missing item plus two general steps", () => {
    const result = checkRecruitmentTransparency({ jobDescription: PPO_OFFER });
    assert.equal(result.recommendations.length, 4 + 2);
    assert.ok(result.recommendations.some((text) => /PPO/.test(text)));
  });

  it("always includes the note that information does not prove authenticity", () => {
    const result = checkRecruitmentTransparency({ jobDescription: PPO_OFFER });
    assert.equal(result.note, TRANSPARENCY_NOTE);
    assert.match(result.note, /does not establish employer authenticity/);
  });

  it("with a fictional-sample line, is marked as sample content and still scores 0", () => {
    const text = `${PPO_OFFER}\n\nFICTIONAL SAMPLE — NOT AN ACTUAL OFFER`;
    assert.equal(detectSampleContent(text), true);
    assert.equal(analyzeJobOffer(text).score, 0);
  });
});

describe("Recruitment Transparency Check: statuses", () => {
  it("an ordinary recruitment message with full details is Information Available", () => {
    const result = checkRecruitmentTransparency({ companyName: "", jobDescription: ORDINARY_OFFER });

    assert.equal(result.status, AVAILABLE);
    assert.ok(result.checks.every((check) => check.passed));
    // only the two general steps
    assert.equal(result.recommendations.length, 2);
    assert.equal(analyzeJobOffer(ORDINARY_OFFER).score, 0);
  });

  it("a named recruiter with only a Gmail address is Limited Information (no website: 5)", () => {
    const text = `We are hiring interns at Acme Technologies Pvt Ltd for our data team this summer.
The internship includes a stipend and two interview rounds. Send your resume to acme.hiring@gmail.com.

Regards,
Priya Sharma`;
    const result = checkRecruitmentTransparency({ jobDescription: text });

    assert.equal(result.status, LIMITED);
    assert.equal(result.penalty, 5);
    assert.deepEqual(checkResults(result), {
      companyName: true,
      recruiter: true,
      contactInfo: true,
      website: false,
    });
  });

  it("a company field and corporate email but a generic signature is Limited Information (10)", () => {
    const text = `Your interview for the internship role is scheduled for Monday at 11 am.
Please bring a printed copy of your resume. Contact careers@acmetech.com with questions about the position.

Regards,
HR Team`;
    const result = checkRecruitmentTransparency({ companyName: "Acme Tech", jobDescription: text });

    assert.equal(result.status, LIMITED);
    assert.equal(result.penalty, 10); // recruiter 5 + website 5
    assert.deepEqual(checkResults(result), {
      companyName: true,
      recruiter: false,
      contactInfo: true,
      website: false,
    });
  });

  it("returns only true/false and fixed text, never the values it found", () => {
    const result = checkRecruitmentTransparency({ jobDescription: ORDINARY_OFFER });
    const json = JSON.stringify(result);

    assert.ok(!json.includes("priya.sharma@acmetech.com"));
    assert.ok(!json.includes("98765"));
    assert.ok(!json.includes("Priya Sharma"));
    assert.ok(!json.includes("acmetech.example.com"));
  });

  it("handles missing input without throwing (Not Assessed, no penalty)", () => {
    const result = checkRecruitmentTransparency();
    assert.equal(result.status, "Not Assessed");
    assert.equal(result.penalty, 0);
    assert.equal(result.checks.length, 4);
  });
});

describe("Recruitment Transparency Check: signatures", () => {
  for (const generic of ["HR Team", "Human Resources", "Recruitment Team", "Hiring Manager"]) {
    it(`"${generic}" is a generic signature`, () => {
      assert.equal(classifySignature(`Please reply soon.\n\nRegards,\n${generic}`), "generic");
    });
  }

  it("a sign-off on the same line is read too", () => {
    assert.equal(classifySignature("Please reply soon.\nRegards, HR Team"), "generic");
  });

  it('"Priya Sharma" is a person', () => {
    assert.equal(classifySignature("Please reply soon.\n\nBest regards,\nPriya Sharma"), "person");
  });

  it('"Priya Sharma, HR Team" is still a person', () => {
    assert.equal(classifySignature("See you soon.\n\nThanks,\nPriya Sharma, HR Team"), "person");
  });

  it("a message with no sign-off has no signature", () => {
    const result = checkRecruitmentTransparency({ jobDescription: "You are selected. Join on Monday." });
    const recruiter = result.checks.find((check) => check.id === "recruiter");

    assert.equal(classifySignature("You are selected. Join on Monday."), "none");
    assert.equal(recruiter.passed, false);
    assert.match(recruiter.detail, /no signature/i);
  });

  it('"Thanks for applying" in the body is not a sign-off', () => {
    assert.equal(classifySignature("Thanks for applying to our program."), "none");
  });

  it("a company name as the signature is not a person", () => {
    assert.notEqual(
      classifySignature("Regards,\nBrightFuture Global Solutions"),
      "person"
    );
  });
});

describe("Recruitment Transparency Check: company name and official channel", () => {
  it("counts the company name from the form field", () => {
    const result = checkRecruitmentTransparency({ companyName: "Acme", jobDescription: "Hello." });
    assert.equal(checkResults(result).companyName, true);
  });

  it("finds a company name in the message", () => {
    for (const text of [
      "You are invited to join BrightFuture Global Solutions as an intern.",
      "Acme Technologies Pvt Ltd is hiring.",
      "Company: Northwind",
    ]) {
      const result = checkRecruitmentTransparency({ jobDescription: text });
      assert.equal(checkResults(result).companyName, true, text);
    }
  });

  it("reports no company when none is given", () => {
    const result = checkRecruitmentTransparency({ jobDescription: "You are selected for the internship." });
    assert.equal(checkResults(result).companyName, false);
  });

  it("a free email address is contact information but not a company website", () => {
    const result = checkRecruitmentTransparency({ jobDescription: "Reply to jobs.desk@yahoo.com" });
    assert.equal(checkResults(result).contactInfo, true);
    assert.equal(checkResults(result).website, false);
  });

  it("a WhatsApp link is not a company website", () => {
    const result = checkRecruitmentTransparency({ jobDescription: "Message us at https://wa.me/919876543210" });
    assert.equal(checkResults(result).website, false);
  });

  it("a company website in the message counts", () => {
    const result = checkRecruitmentTransparency({ jobDescription: "Apply at www.acmetech.com/careers" });
    assert.equal(checkResults(result).website, true);
  });
});

describe("Recruitment Transparency Check: the 8-rule content score ignores ordinary offer wording", () => {
  it("congratulations, selection, hybrid and PPO wording add 0 points", () => {
    for (const text of [
      "Congratulations on your offer!",
      "You have been selected for the internship.",
      "This is a hybrid internship.",
      "A pre-placement offer (PPO) may be given based on performance.",
      "Conditional PPO subject to your final evaluation.",
    ]) {
      const result = analyzeJobOffer(text);
      assert.equal(result.score, 0, text);
      assert.equal(result.warnings.length, 0, text);
    }
  });

  it("the existing high-risk sample still scores 100 with all 8 warnings", () => {
    const result = analyzeJobOffer(HIGH_RISK_OFFER);
    assert.equal(result.score, 100);
    assert.equal(result.riskLevel, "High Risk");
    assert.equal(result.warnings.length, 8);
  });

  it("transparency and sample content are reported independently of the score", () => {
    const transparency = checkRecruitmentTransparency({
      companyName: "BrightFuture Global Solutions",
      jobDescription: HIGH_RISK_OFFER,
    });

    assert.equal(transparency.status, INSUFFICIENT);
    assert.equal(detectSampleContent(HIGH_RISK_OFFER), true);
  });
});

describe("detectSampleContent", () => {
  for (const text of [
    "FICTIONAL SAMPLE — NOT AN ACTUAL OFFER",
    "This is a fictional example.",
    "Note: this is not a real job offer.",
    "This is not a genuine offer.",
    "For demonstration purposes only.",
    "This is a sample message for testing.",
    "This is a test offer.",
  ]) {
    it(`detects "${text}"`, () => {
      assert.equal(detectSampleContent(text), true);
    });
  }

  for (const text of [
    "Please share a sample of your work before we make an offer.",
    "We are happy to offer you the role.",
    "Your offer letter is attached.",
    "",
  ]) {
    it(`does not flag "${text}"`, () => {
      assert.equal(detectSampleContent(text), false);
    });
  }

  it("ignores non-text input", () => {
    assert.equal(detectSampleContent(undefined), false);
    assert.equal(detectSampleContent(42), false);
  });
});
