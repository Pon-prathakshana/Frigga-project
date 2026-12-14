import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { assessRisk, SCORE_EXPLANATION } from "../utils/riskAssessment.js";

// 27 words with several recruitment terms, so transparency is assessed.
const BASE =
  "We are happy to inform you that you have been selected for the Software Developer Intern role after reviewing your resume and interview performance last week.";

// Builds a message with or without each piece of employer information.
function build({ company = true, recruiter = true, contact = true, website = true, extra = "" } = {}) {
  return [
    BASE,
    company ? "The role is with Northwind Analytics Pvt Ltd." : "",
    extra,
    contact ? "Write to asha.rao@northwind-analytics.com with any questions." : "",
    website ? "Details: https://www.northwind-analytics.com/careers" : "",
    "",
    "Regards,",
    recruiter ? "Asha Rao" : "HR Team",
  ].join("\n");
}

const assess = (jobDescription, extra = {}) => assessRisk({ jobDescription, ...extra });

describe("assessRisk: separate scores", () => {
  it("returns suspicious content, transparency penalty and overall score", () => {
    const result = assess(build({ extra: "Please pay the registration fee of Rs 2,000." , website: false }));
    assert.equal(result.scoringVersion, 2);
    assert.equal(result.suspiciousContentScore, 35);
    assert.equal(result.transparencyPenalty, 5);
    assert.equal(result.score, 40);
    assert.equal(result.riskLevel, "Moderate Risk");
    assert.equal(result.scoreExplanation, SCORE_EXPLANATION);
    assert.match(result.scoreExplanation, /not confirmed fraud/);
    assert.match(result.scoreExplanation, /does not mean the offer or employer is verified or safe/);
  });

  it("a complete, ordinary message scores 0 with Information Available", () => {
    const result = assess(build());
    assert.equal(result.score, 0);
    assert.equal(result.riskLevel, "Low Risk");
    assert.equal(result.transparency.status, "Information Available");
  });
});

describe("assessRisk: conditional PPO offers", () => {
  it("a genuine conditional PPO offer with full details scores 0", () => {
    const result = assess(
      build({
        extra:
          "This is a hybrid internship. Based on your performance, you may be offered a pre-placement offer (PPO) at the end.",
      })
    );
    assert.equal(result.score, 0);
  });

  it("a PPO message with no employer information scores 35 from transparency only", () => {
    const result = assess(
      build({
        company: false,
        recruiter: false,
        contact: false,
        website: false,
        extra: "A conditional PPO may follow based on performance.",
      })
    );
    assert.equal(result.suspiciousContentScore, 0);
    assert.equal(result.transparencyPenalty, 35);
    assert.equal(result.score, 35);
    assert.equal(result.transparency.status, "Insufficient Information");
  });
});

describe("assessRisk: transparency weights, cap and context gate", () => {
  it("each missing item adds its weight", () => {
    assert.equal(assess(build({ company: false })).transparencyPenalty, 15);
    assert.equal(assess(build({ recruiter: false })).transparencyPenalty, 5);
    assert.equal(assess(build({ contact: false })).transparencyPenalty, 10);
    assert.equal(assess(build({ website: false })).transparencyPenalty, 5);
  });

  it("the form fields count as company, contact and website information", () => {
    const result = assess(build({ company: false, contact: false, website: false }), {
      recruiterEmail: "asha.rao@northwind-analytics.com",
      companyWebsite: "northwind-analytics.com",
    });
    assert.equal(result.transparencyPenalty, 0);
  });

  it("short fragments are Not Assessed and keep their content score", () => {
    const result = assess("Pay the registration fee and share your OTP.");
    assert.equal(result.transparency.status, "Not Assessed");
    assert.equal(result.transparencyPenalty, 0);
    assert.equal(result.score, 70);
  });

  it("long text without recruitment terms is Not Assessed", () => {
    const text = "The weather today is pleasant and the park near the river is full of people walking dogs, reading books, playing football and enjoying the sunshine with friends and family.";
    assert.equal(assess(text).transparency.status, "Not Assessed");
  });

  it("the combined score never exceeds 100", () => {
    const result = assess(
      build({
        company: false,
        recruiter: false,
        contact: false,
        website: false,
        extra: "Pay the registration fee today. Share your OTP. Install AnyDesk. No interview required.",
      })
    );
    assert.equal(result.score, 100);
    assert.equal(result.transparencyPenalty, 35);
  });
});

describe("assessRisk: score boundaries", () => {
  it("25 is Low Risk and 30 is Moderate Risk", () => {
    // no interview (20) + website missing (5) = 25
    const low = assess(build({ website: false, extra: "No interview required." }));
    assert.equal(low.score, 25);
    assert.equal(low.riskLevel, "Low Risk");

    // guaranteed selection (15) + company missing (15) = 30
    const moderate = assess(build({ company: false, extra: "This is a guaranteed job." }));
    assert.equal(moderate.score, 30);
    assert.equal(moderate.riskLevel, "Moderate Risk");
  });

  it("55 is Moderate Risk and 60 is High Risk", () => {
    const fee = "Please pay the registration fee of Rs 2,000.";
    // fee (35) + company (15) + website (5) = 55
    const moderate = assess(build({ company: false, website: false, extra: fee }));
    assert.equal(moderate.score, 55);
    assert.equal(moderate.riskLevel, "Moderate Risk");

    // + generic signature (5) = 60
    const high = assess(build({ company: false, website: false, recruiter: false, extra: fee }));
    assert.equal(high.score, 60);
    assert.equal(high.riskLevel, "High Risk");
  });
});

describe("assessRisk: sender analysis and sample content", () => {
  it("an inconsistent email domain adds the domain-mismatch rule (20)", () => {
    const result = assess(build(), {
      recruiterEmail: "hr@talent-bridge-hiring.com",
      companyWebsite: "northwind-analytics.com",
    });
    assert.equal(result.suspiciousContentScore, 20);
    assert.ok(result.warnings.some((warning) => warning.rule === "Contact domain inconsistent with company website"));
  });

  it("a Gmail recruiter email is not scored", () => {
    const result = assess(build(), {
      recruiterEmail: "northwind.hr@gmail.com",
      companyWebsite: "northwind-analytics.com",
    });
    assert.equal(result.suspiciousContentScore, 0);
    assert.ok(result.senderAnalysis.observations.some((o) => o.code === "personal-email"));
  });

  it("a fictional-sample disclaimer is informational only", () => {
    const plain = assess(build());
    const sample = assess(`${build()}\n\nFICTIONAL SAMPLE — NOT AN ACTUAL OFFER`);
    assert.equal(sample.isSampleContent, true);
    assert.equal(sample.score, plain.score);
  });
});
