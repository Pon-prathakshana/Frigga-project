// Small, dependency-free classification metrics.
// "Positive" means the message was predicted / labelled as suspicious.

/**
 * @param {{ actual: boolean, predicted: boolean }[]} pairs
 * @returns {{ tp, fp, tn, fn }}
 */
export function confusionMatrix(pairs) {
  const matrix = { tp: 0, fp: 0, tn: 0, fn: 0 };
  for (const { actual, predicted } of pairs) {
    if (actual && predicted) matrix.tp += 1;
    else if (!actual && predicted) matrix.fp += 1;
    else if (!actual && !predicted) matrix.tn += 1;
    else matrix.fn += 1;
  }
  return matrix;
}

// Returns 0 instead of NaN when the denominator is 0.
function safeDivide(numerator, denominator) {
  return denominator === 0 ? 0 : numerator / denominator;
}

/**
 * @param {{ tp, fp, tn, fn }} matrix
 * @returns {{ precision, recall, f1, accuracy }}
 */
export function computeMetrics({ tp, fp, tn, fn }) {
  const precision = safeDivide(tp, tp + fp);
  const recall = safeDivide(tp, tp + fn);
  const f1 = safeDivide(2 * precision * recall, precision + recall);
  const accuracy = safeDivide(tp + tn, tp + fp + tn + fn);
  return { precision, recall, f1, accuracy };
}

export function formatPercent(value) {
  return `${(value * 100).toFixed(1)}%`;
}
