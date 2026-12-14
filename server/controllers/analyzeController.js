import Analysis from "../models/Analysis.js";
import { assessRisk } from "../utils/riskAssessment.js";
import { validateAnalysisInput } from "../utils/validateAnalysisInput.js";
import { redactWarnings } from "../utils/redactSensitive.js";
import { logError } from "../utils/logger.js";

/**
 * POST /api/analyze
 * Body: { jobDescription, companyName?, jobTitle?, recruiterEmail?, companyWebsite? }
 */
export const analyzeJobDescription = async (req, res) => {
  // 1. Validate the input (strict: unknown fields and non-text values are rejected)
  const { isValid, errors, data } = validateAnalysisInput(req.body);

  if (!isValid) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors,
    });
  }

  // 2. Run the analysis (scoring version 2):
  //    suspicious content + transparency penalty = overall score
  let result;
  try {
    result = assessRisk(data);
  } catch (error) {
    logError("Error analyzing job offer", error);
    return res.status(500).json({
      success: false,
      message: "Something went wrong while analyzing the job offer",
    });
  }

  // 3. Save a SUMMARY to MongoDB.
  //    Not saved: the job description, the recruiter email, the website, or
  //    the domains found. Warning phrases are redacted.
  try {
    const saved = await Analysis.create({
      companyName: data.companyName,
      jobTitle: data.jobTitle,
      scoringVersion: result.scoringVersion,
      riskScore: result.score,
      riskLevel: result.riskLevel,
      suspiciousContentScore: result.suspiciousContentScore,
      transparencyPenalty: result.transparencyPenalty,
      warnings: redactWarnings(result.warnings),
      recommendations: result.recommendations,
      disclaimer: result.disclaimer,
      transparency: result.transparency,
      senderAnalysis: { observations: result.senderAnalysis.observations },
      isSampleContent: result.isSampleContent,
    });

    // 4. Send the full result back to the person who submitted it
    return res.status(200).json({
      success: true,
      data: {
        id: saved._id.toString(),
        companyName: data.companyName,
        jobTitle: data.jobTitle,
        ...result,
        createdAt: saved.createdAt,
      },
    });
  } catch (error) {
    logError("Error saving analysis", error);
    return res.status(500).json({
      success: false,
      message: "Analysis could not be saved. Please try again later.",
    });
  }
};
