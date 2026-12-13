import mongoose from "mongoose";

export const RISK_LEVELS = ["Low Risk", "Moderate Risk", "High Risk"];

// One warning found by the detection engine.
// _id: false -> warnings are part of the analysis and don't need their own IDs.
const warningSchema = new mongoose.Schema(
  {
    rule: { type: String, required: true },
    matchedPhrase: { type: String, default: "" }, // redacted before saving
    points: { type: Number, required: true, min: 0, max: 100 },
    explanation: { type: String, default: "" },
    recommendation: { type: String, default: "" },
  },
  { _id: false }
);

// One saved analysis.
// The original job description is deliberately NOT stored.
const analysisSchema = new mongoose.Schema(
  {
    companyName: { type: String, trim: true, maxlength: 200, default: "" },
    jobTitle: { type: String, trim: true, maxlength: 200, default: "" },
    riskScore: {
      type: Number,
      required: true,
      min: [0, "riskScore cannot be less than 0"],
      max: [100, "riskScore cannot be more than 100"],
      validate: {
        validator: Number.isInteger,
        message: "riskScore must be a whole number",
      },
    },
    riskLevel: { type: String, required: true, enum: RISK_LEVELS },
    warnings: { type: [warningSchema], default: [] },
    recommendations: { type: [String], default: [] },
    disclaimer: { type: String, required: true },
  },
  {
    timestamps: true, // adds createdAt and updatedAt automatically
  }
);

// Makes "newest first" queries fast
analysisSchema.index({ createdAt: -1 });

const Analysis = mongoose.model("Analysis", analysisSchema);

/**
 * Turns a saved document into the JSON shape the API returns.
 */
export function toAnalysisResponse(doc) {
  return {
    id: doc._id.toString(),
    companyName: doc.companyName,
    jobTitle: doc.jobTitle,
    riskScore: doc.riskScore,
    riskLevel: doc.riskLevel,
    warnings: doc.warnings.map((warning) => ({
      rule: warning.rule,
      matchedPhrase: warning.matchedPhrase,
      points: warning.points,
      explanation: warning.explanation,
      recommendation: warning.recommendation,
    })),
    recommendations: [...doc.recommendations],
    disclaimer: doc.disclaimer,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

export default Analysis;
