import { TriangleAlert, Lightbulb } from "lucide-react";

/**
 * One detected warning sign: rule name, points, matched phrase,
 * explanation and the recommended action.
 *
 * headingLevel keeps the page outline correct: use 3 under an <h2>
 * section, 4 under an <h3> section.
 */
function WarningCard({ warning, headingLevel = 3 }) {
  const Heading = headingLevel === 4 ? "h4" : "h3";

  return (
    <article className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition-shadow hover:shadow-md sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <Heading className="flex min-w-0 items-center gap-2 font-semibold text-slate-900">
          <TriangleAlert className="h-5 w-5 shrink-0 text-amber-600" aria-hidden="true" />
          <span className="break-words">{warning.rule}</span>
        </Heading>
        <span className="whitespace-nowrap rounded-full bg-primary-soft px-2.5 py-1 text-xs font-semibold text-primary">
          +{warning.points} points
        </span>
      </div>

      <div className="mt-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Matched phrase
        </p>
        <p className="mt-1 break-words">
          <mark className="rounded-sm bg-amber-100 px-1.5 py-0.5 font-semibold text-slate-900 [box-decoration-break:clone]">
            “{warning.matchedPhrase}”
          </mark>
        </p>
      </div>

      <p className="mt-4 text-sm leading-relaxed text-slate-600">{warning.explanation}</p>

      <div className="mt-4 flex gap-2 rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
        <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
        <p>
          <span className="font-semibold text-slate-900">Recommended action: </span>
          {warning.recommendation}
        </p>
      </div>
    </article>
  );
}

export default WarningCard;
