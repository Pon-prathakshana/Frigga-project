// Checks the evaluation dataset and the metric maths.
// These tests deliberately make NO claims about detection accuracy.

import { test } from "node:test";
import assert from "node:assert/strict";
import { dataset, LABELS } from "../evaluation/dataset.js";
import { confusionMatrix, computeMetrics, formatPercent } from "../evaluation/metrics.js";
import { evaluate, THRESHOLDS } from "../evaluation/runEvaluation.js";
import { TRANSPARENCY_STATUSES } from "../utils/transparencyCheck.js";

test("dataset has at least 30 messages", () => {
  assert.ok(dataset.length >= 30);
});

test("dataset is balanced between suspicious and ordinary messages", () => {
  const suspicious = dataset.filter((item) => item.label === "suspicious").length;
  const ordinary = dataset.filter((item) => item.label === "ordinary").length;
  assert.equal(suspicious, ordinary);
});

test("every dataset item is well formed", () => {
  const ids = new Set();
  for (const item of dataset) {
    assert.ok(!ids.has(item.id), `duplicate id ${item.id}`);
    ids.add(item.id);
    assert.ok(LABELS.includes(item.label), `${item.id} has an unknown label`);
    assert.ok(TRANSPARENCY_STATUSES.includes(item.expectedTransparency), `${item.id} has an unknown status`);
    assert.equal(typeof item.category, "string");
    assert.equal(typeof item.input.jobDescription, "string");
    assert.ok(item.input.jobDescription.trim().length > 0);
  }
});

test("confusionMatrix counts each outcome", () => {
  const matrix = confusionMatrix([
    { actual: true, predicted: true },
    { actual: true, predicted: false },
    { actual: false, predicted: true },
    { actual: false, predicted: false },
    { actual: false, predicted: false },
  ]);
  assert.deepEqual(matrix, { tp: 1, fp: 1, tn: 2, fn: 1 });
});

test("computeMetrics calculates precision, recall, F1 and accuracy", () => {
  const metrics = computeMetrics({ tp: 8, fp: 2, tn: 6, fn: 4 });
  assert.equal(metrics.precision, 0.8);
  assert.equal(metrics.recall, 8 / 12);
  assert.ok(Math.abs(metrics.f1 - (2 * 0.8 * (8 / 12)) / (0.8 + 8 / 12)) < 1e-12);
  assert.equal(metrics.accuracy, 0.7);
});

test("computeMetrics returns 0 instead of NaN for empty denominators", () => {
  assert.deepEqual(computeMetrics({ tp: 0, fp: 0, tn: 0, fn: 0 }), {
    precision: 0,
    recall: 0,
    f1: 0,
    accuracy: 0,
  });
});

test("formatPercent shows one decimal place", () => {
  assert.equal(formatPercent(0.8333), "83.3%");
});

test("evaluate reports every threshold and every message", () => {
  const report = evaluate();
  assert.equal(report.total, dataset.length);
  assert.equal(report.thresholds.length, THRESHOLDS.length);
  assert.equal(report.perMessage.length, dataset.length);
  for (const threshold of report.thresholds) {
    const { tp, fp, tn, fn } = threshold.matrix;
    assert.equal(tp + fp + tn + fn, dataset.length);
  }
  assert.equal(
    report.transparency.agreed + report.transparency.mismatches.length,
    report.transparency.total
  );
});
