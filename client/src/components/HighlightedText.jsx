import { splitTextByPhrases } from "../utils/highlightText.js";

/**
 * Shows the submitted text exactly as it was written (line breaks and spaces
 * kept by whitespace-pre-wrap), with the suspicious phrases highlighted.
 *
 * Every part is rendered as a normal React text node or <mark> element,
 * so the text can never inject HTML (no dangerouslySetInnerHTML).
 */
function HighlightedText({ text, warnings }) {
  const parts = splitTextByPhrases(text, warnings);

  return (
    <p className="whitespace-pre-wrap break-words text-[15px] leading-8 text-slate-800">
      {parts.map((part, index) => {
        if (part.warnings.length === 0) {
          return <span key={index}>{part.text}</span>;
        }

        const ruleNames = part.warnings.map((warning) => warning.rule).join(", ");

        return (
          <mark
            key={index}
            title={`Flagged: ${ruleNames}`}
            className="rounded-sm bg-amber-100 px-0.5 font-semibold text-slate-900 underline decoration-amber-600 decoration-2 underline-offset-4 [box-decoration-break:clone]"
          >
            {part.text}
            {/* Screen readers hear which rule the phrase matched */}
            <span className="sr-only"> (flagged: {ruleNames})</span>
          </mark>
        );
      })}
    </p>
  );
}

export default HighlightedText;
