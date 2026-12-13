export const ALL_RISK_LEVELS = "all";

/**
 * Filters saved analyses by a search term (company name or job title,
 * case-insensitive) and by risk level. The original order is kept,
 * so newest-first stays newest-first.
 */
export function filterAnalyses(analyses, searchTerm = "", riskLevel = ALL_RISK_LEVELS) {
  const term = searchTerm.trim().toLowerCase();

  return analyses.filter((analysis) => {
    const company = (analysis.companyName ?? "").toLowerCase();
    const title = (analysis.jobTitle ?? "").toLowerCase();

    const matchesSearch = !term || company.includes(term) || title.includes(term);
    const matchesRisk = riskLevel === ALL_RISK_LEVELS || analysis.riskLevel === riskLevel;

    return matchesSearch && matchesRisk;
  });
}
