// Runs the scoring code on the labelled synthetic dataset and prints
// precision, recall and F1. Usage: npm run evaluate --prefix server
//
// Suspicious content and transparency are evaluated SEPARATELY:
// - the suspicious-content score is compared with the "suspicious" labels
// - the transparency status is compared with the expected status
// The overall score (content + transparency) is reported for reference only.
//
// The dataset is synthetic and small. These numbers do not establish
// real-world accuracy.

import { pathToFileURL } from "node:url";
import { dataset } from "./dataset.js";
import { confusionMatrix, computeMetrics, formatPercent } from "./metrics.js";
import { assessRisk } from "../utils/riskAssessment.js";

// Documented decision thresholds
export const THRESHOLDS = [
  { name: "Suspicious content score >= 30 (primary)", field: "suspiciousContentScore", min: 30 },
  { name: "Suspicious content score >= 60 (strict)", field: "suspiciousContentScore", min: 60 },
  { name: "Overall score >= 30 (reference only)", field: "score", min: 30 },
];

export function evaluate(items = dataset) {
  const results = items.map((item) => ({ item, result: assessRisk(item.input) }));

  const thresholds = THRESHOLDS.map((threshold) => {
    const pairs = results.map(({ item, result }) => ({
      actual: item.label === "suspicious",
      predicted: result[threshold.field] >= threshold.min,
    }));
    const matrix = confusionMatrix(pairs);
    const misclassified = results
      .filter((_, index) => pairs[index].actual !== pairs[index].predicted)
      .map(({ item, result }) => ({
        id: item.id,
        label: item.label,
        category: item.category,
        value: result[threshold.field],
      }));
    return { ...threshold, matrix, metrics: computeMetrics(matrix), misclassified };
  });

  const transparencyMismatches = results
    .filter(({ item, result }) => item.expectedTransparency !== result.transparency.status)
    .map(({ item, result }) => ({
      id: item.id,
      expected: item.expectedTransparency,
      actual: result.transparency.status,
    }));

  return {
    total: items.length,
    suspiciousCount: items.filter((item) => item.label === "suspicious").length,
    thresholds,
    transparency: {
      agreed: items.length - transparencyMismatches.length,
      total: items.length,
      mismatches: transparencyMismatches,
    },
    perMessage: results.map(({ item, result }) => ({
      id: item.id,
      label: item.label,
      suspiciousContentScore: result.suspiciousContentScore,
      transparencyPenalty: result.transparencyPenalty,
      score: result.score,
      transparencyStatus: result.transparency.status,
    })),
  };
}

function printReport(report) {
  console.log("ScamSense evaluation on the SYNTHETIC dataset");
  console.log(
    `Messages: ${report.total} (${report.suspiciousCount} suspicious, ${report.total - report.suspiciousCount} ordinary)`
  );
  console.log("Note: synthetic, hand-written examples. This does not establish real-world accuracy.\n");

  console.log("Per message (suspicious content / transparency penalty / overall, transparency status):");
  for (const row of report.perMessage) {
    console.log(
      `  ${row.id} ${row.label.padEnd(10)} ${String(row.suspiciousContentScore).padStart(3)} / ` +
        `${String(row.transparencyPenalty).padStart(2)} / ${String(row.score).padStart(3)}  ${row.transparencyStatus}`
    );
  }

  for (const threshold of report.thresholds) {
    const { tp, fp, tn, fn } = threshold.matrix;
    const { precision, recall, f1, accuracy } = threshold.metrics;
    console.log(`\n${threshold.name}`);
    console.log(`  TP ${tp}  FP ${fp}  TN ${tn}  FN ${fn}`);
    console.log(
      `  Precision ${formatPercent(precision)}  Recall ${formatPercent(recall)}  ` +
        `F1 ${formatPercent(f1)}  Accuracy ${formatPercent(accuracy)}`
    );
    for (const miss of threshold.misclassified) {
      console.log(`  misclassified: ${miss.id} (${miss.label}, ${miss.category}) value ${miss.value}`);
    }
  }

  console.log(
    `\nTransparency status agreement: ${report.transparency.agreed}/${report.transparency.total}`
  );
  for (const miss of report.transparency.mismatches) {
    console.log(`  ${miss.id}: expected "${miss.expected}", got "${miss.actual}"`);
  }
}

// Only print when run directly (not when imported by tests)
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  printReport(evaluate());
}
