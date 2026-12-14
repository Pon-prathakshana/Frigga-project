import mongoose from "mongoose";
import { TRANSPARENCY_STATUSES, MAX_TRANSPARENCY_PENALTY } from "../utils/transparencyCheck.js";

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
    // Scoring version 2 (optional, so older warnings stay valid):
    counted: { type: Boolean }, // false = overlaps a stronger rule, 0 points
    countedUnder: { type: String },
    detail: { type: String }, // fixed text, e.g. "link shortener"
  },
  { _id: false }
);

// One item of the Recruitment Transparency Check (true/false + fixed text only).
const transparencyCheckItemSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    label: { type: String, default: "" },
    passed: { type: Boolean, required: true },
    detail: { type: String, default: "" },
    // Scoring version 2:
    weight: { type: Number, min: 0, max: MAX_TRANSPARENCY_PENALTY },
    points: { type: Number, min: 0, max: MAX_TRANSPARENCY_PENALTY },
  },
  { _id: false }
);

// Recruitment Transparency Check. Stores no names, emails, URLs or phone numbers.
const transparencySchema = new mongoose.Schema(
  {
    status: { type: String, required: true, enum: TRANSPARENCY_STATUSES },
    checks: { type: [transparencyCheckItemSchema], default: [] },
    recommendations: { type: [String], default: [] },
    note: { type: String, default: "" },
    // Scoring version 2:
    assessed: { type: Boolean },
    penalty: { type: Number, min: 0, max: MAX_TRANSPARENCY_PENALTY },
  },
  { _id: false }
);

// One sender/URL observation. Fixed text only: the recruiter email and the
// website the user typed are NOT stored.
const observationSchema = new mongoose.Schema(
  {
    code: { type: String, required: true },
    severity: { type: String, enum: ["info", "warning"], required: true },
    message: { type: String, default: "" },
  },
  { _id: false }
);

const senderAnalysisSchema = new mongoose.Schema(
  {
    observations: { type: [observationSchema], default: [] },
  },
  { _id: false }
);

// One saved analysis.
// The original job description is deliberately NOT stored.
const analysisSchema = new mongoose.Schema(
  {
    companyName: { type: String, trim: true, maxlength: 200, default: "" },
    jobTitle: { type: String, trim: true, maxlength: 200, default: "" },
    // The OVERALL score (for version 1 records: the suspicious content score)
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
    // Added later: optional, so records saved before this feature stay valid.
    transparency: { type: transparencySchema, default: null },
    isSampleContent: { type: Boolean, default: false },

    // Scoring version 2. NO default on purpose: records without it are
    // version 1 and are shown as such, never recalculated.
    scoringVersion: { type: Number, min: 1 },
    suspiciousContentScore: { type: Number, min: 0, max: 100 },
    transparencyPenalty: { type: Number, min: 0, max: MAX_TRANSPARENCY_PENALTY },
    senderAnalysis: { type: senderAnalysisSchema, default: null },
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
 * Older records (no scoringVersion) are returned as version 1 with null
 * for the version 2 fields. Their scores are never recalculated.
 */
export function toAnalysisResponse(doc) {
  return {
    id: doc._id.toString(),
    companyName: doc.companyName,
    jobTitle: doc.jobTitle,
    scoringVersion: doc.scoringVersion ?? 1,
    riskScore: doc.riskScore,
    riskLevel: doc.riskLevel,
    suspiciousContentScore: doc.suspiciousContentScore ?? null,
    transparencyPenalty: doc.transparencyPenalty ?? null,
    warnings: doc.warnings.map((warning) => ({
      rule: warning.rule,
      matchedPhrase: warning.matchedPhrase,
      points: warning.points,
      counted: warning.counted ?? true,
      countedUnder: warning.countedUnder ?? "",
      detail: warning.detail ?? "",
      explanation: warning.explanation,
      recommendation: warning.recommendation,
    })),
    recommendations: [...doc.recommendations],
    disclaimer: doc.disclaimer,
    // Older records have no transparency data
    transparency: doc.transparency
      ? {
          status: doc.transparency.status,
          assessed: doc.transparency.assessed ?? null,
          penalty: doc.transparency.penalty ?? null,
          checks: (doc.transparency.checks || []).map((check) => ({
            id: check.id,
            label: check.label,
            passed: check.passed,
            weight: check.weight ?? null,
            points: check.points ?? null,
            detail: check.detail,
          })),
          recommendations: [...(doc.transparency.recommendations || [])],
          note: doc.transparency.note,
        }
      : null,
    senderAnalysis: doc.senderAnalysis
      ? {
          observations: (doc.senderAnalysis.observations || []).map((item) => ({
            code: item.code,
            severity: item.severity,
            message: item.message,
          })),
        }
      : null,
    isSampleContent: doc.isSampleContent ?? false,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

export default Analysis;
