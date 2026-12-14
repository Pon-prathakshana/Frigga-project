// Overall risk assessment (scoring version 2).
//
//   overall score = min(100, suspicious content score + transparency penalty)
//   risk level    = 0-29 Low, 30-59 Moderate, 60-100 High   (from the overall score)
//
// The two parts are kept separate so the result can be explained:
// - suspicious content: wording and links that match known scam patterns
// - transparency penalty: missing employer information (uncertainty, not fraud)

import {
  analyzeSuspiciousContent,
  getRiskLevel,
  MAX_SCORE,
  SCORING_VERSION,
} from "./scamDetector.js";
import { checkRecruitmentTransparency, detectSampleContent } from "./transparencyCheck.js";
import { analyzeSender } from "./senderAnalysis.js";

export const SCORE_EXPLANATION =
  "Overall score = suspicious content score + transparency penalty (maximum 100). " +
  "Transparency points reflect uncertainty caused by missing employer information, not confirmed fraud. " +
  "A score of 0 means no known risk indicators were detected; it does not mean the offer or employer is verified or safe.";

/**
 * @param {{ companyName?, jobTitle?, jobDescription, recruiterEmail?, companyWebsite? }} input
 */
export function assessRisk(input = {}) {
  const {
    companyName = "",
    jobDescription = "",
    recruiterEmail = "",
    companyWebsite = "",
  } = input;

  const sender = analyzeSender({ recruiterEmail, companyWebsite, companyName, jobDescription });

  const suspicious = analyzeSuspiciousContent(jobDescription, {
    companyName,
    extraFindings: sender.findings,
  });

  const transparency = checkRecruitmentTransparency({
    companyName,
    jobDescription,
    recruiterEmail,
    companyWebsite,
  });

  const score = Math.min(MAX_SCORE, suspicious.score + transparency.penalty);

  return {
    scoringVersion: SCORING_VERSION,
    score,
    riskLevel: getRiskLevel(score),
    suspiciousContentScore: suspicious.score,
    transparencyPenalty: transparency.penalty,
    warnings: suspicious.warnings,
    recommendations: suspicious.recommendations,
    disclaimer: suspicious.disclaimer,
    scoreExplanation: SCORE_EXPLANATION,
    transparency,
    senderAnalysis: {
      observations: sender.observations,
      // Shown in the live response only; never stored.
      emailDomain: sender.emailDomain,
      websiteDomain: sender.websiteDomain,
    },
    isSampleContent: detectSampleContent(jobDescription),
  };
}
