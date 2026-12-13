/**
 * Splits a text into plain and highlighted parts, based on the warnings'
 * matched phrases. The result is rendered with normal React elements,
 * so no HTML is ever injected into the page.
 *
 * Example:
 *   splitTextByPhrases("Pay the registration fee now", [{ rule: "Fees", matchedPhrase: "registration fee" }])
 *   -> [
 *        { text: "Pay the ", warnings: [] },
 *        { text: "registration fee", warnings: [{ rule: "Fees", ... }] },
 *        { text: " now", warnings: [] },
 *      ]
 *
 * Overlapping phrases are merged into one highlight that lists every rule,
 * e.g. "pay the registration fee immediately" (urgency) contains
 * "registration fee" (fees).
 *
 * Limitation: the API returns the matched phrase, not its position, so every
 * occurrence of the phrase is highlighted (including one in a negated sentence).
 */
export function splitTextByPhrases(text, warnings = []) {
  if (!text) return [];

  const lowerText = text.toLowerCase();
  const ranges = [];

  // 1. Find every place where each matched phrase appears (ignoring case)
  for (const warning of warnings) {
    const phrase = warning.matchedPhrase?.toLowerCase();
    if (!phrase) continue;

    let start = lowerText.indexOf(phrase);
    while (start !== -1) {
      ranges.push({ start, end: start + phrase.length, warnings: [warning] });
      start = lowerText.indexOf(phrase, start + phrase.length);
    }
  }

  // 2. Sort by position and merge ranges that overlap
  ranges.sort((a, b) => a.start - b.start || b.end - a.end);

  const merged = [];
  for (const range of ranges) {
    const last = merged[merged.length - 1];

    if (last && range.start < last.end) {
      last.end = Math.max(last.end, range.end);
      for (const warning of range.warnings) {
        if (!last.warnings.includes(warning)) last.warnings.push(warning);
      }
    } else {
      merged.push({ ...range, warnings: [...range.warnings] });
    }
  }

  // 3. Build the list of parts (the text itself is never changed)
  const parts = [];
  let position = 0;
  for (const range of merged) {
    if (range.start > position) {
      parts.push({ text: text.slice(position, range.start), warnings: [] });
    }
    parts.push({ text: text.slice(range.start, range.end), warnings: range.warnings });
    position = range.end;
  }
  if (position < text.length) {
    parts.push({ text: text.slice(position), warnings: [] });
  }

  return parts;
}
