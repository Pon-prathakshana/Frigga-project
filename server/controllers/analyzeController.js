import Analysis from "../models/Analysis.js";
import { analyzeJobOffer } from "../utils/scamDetector.js";
import { validateAnalysisInput } from "../utils/validateAnalysisInput.js";
import { redactWarnings } from "../utils/redactSensitive.js";

/**
 * POST /api/analyze
 * Body: { companyName?, jobTitle?, jobDescription }
 */
export const analyzeJobDescription = async (req, res) => {
  // 1. Validate the input
  const { isValid, errors, data } = validateAnalysisInput(req.body);

  if (!isValid) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors,
    });
  }

  // 2. Run the rule-based analysis
  let result;
  try {
    result = analyzeJobOffer(data.jobDescription);
  } catch (error) {
    console.error("Error analyzing job offer:", error);
    return res.status(500).json({
      success: false,
      message: "Something went wrong while analyzing the job offer",
    });
  }

  // 3. Save it to MongoDB.
  //    The job description itself is NOT saved, and warning phrases are redacted.
  try {
    const saved = await Analysis.create({
      companyName: data.companyName,
      jobTitle: data.jobTitle,
      riskScore: result.score,
      riskLevel: result.riskLevel,
      warnings: redactWarnings(result.warnings),
      recommendations: result.recommendations,
      disclaimer: result.disclaimer,
    });

    // 4. Send the result (same fields as before, plus the database id)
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
    console.error("Error saving analysis:", error);
    return res.status(500).json({
      success: false,
      message: "Analysis could not be saved. Please try again later.",
    });
  }
};
