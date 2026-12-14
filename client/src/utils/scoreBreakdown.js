/**
 * Describes how an analysis score was calculated, for the result page and
 * the History details.
 *
 * Version 2:  overall = min(100, suspicious content + transparency penalty)
 * Version 1:  older records, scored by the eight content rules only.
 *             They are shown as they were saved, never recalculated.
 */

export const MAX_TRANSPARENCY_PENALTY = 35;

export function getScoreBreakdown(analysis) {
  const version = analysis?.scoringVersion ?? 1;
  const overall = analysis?.riskScore ?? 0;

  if (
    version < 2 ||
    typeof analysis?.suspiciousContentScore !== "number" ||
    typeof analysis?.transparencyPenalty !== "number"
  ) {
    return { version, hasBreakdown: false, overall };
  }

  return {
    version,
    hasBreakdown: true,
    overall,
    suspiciousContent: analysis.suspiciousContentScore,
    transparencyPenalty: analysis.transparencyPenalty,
    // True when the two parts add up to more than 100 and the total was capped
    capped: analysis.suspiciousContentScore + analysis.transparencyPenalty > 100,
  };
}

/**
 * Text shown when nothing at all was found.
 * A score of 0 is never described as safe or verified.
 */
export const NO_INDICATORS_TITLE = "No known risk indicators detected";
export const NO_INDICATORS_TEXT =
  "This does not mean the offer or employer is verified or safe. Still verify the employer before sharing personal details.";
