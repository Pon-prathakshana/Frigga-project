import { Check, X, Info, ClipboardCheck, ClipboardList, ClipboardX, CircleDashed } from "lucide-react";

// Neutral colours on purpose: this describes missing information, not a risk level,
// so it never uses the red / amber / green risk colours.
const STATUS_STYLES = {
  "Information Available": {
    icon: ClipboardCheck,
    className: "bg-sky-50 text-sky-800 ring-sky-200",
  },
  "Limited Information": {
    icon: ClipboardList,
    className: "bg-indigo-50 text-indigo-800 ring-indigo-200",
  },
  "Insufficient Information": {
    icon: ClipboardX,
    className: "bg-slate-100 text-slate-800 ring-slate-300",
  },
  "Not Assessed": {
    icon: CircleDashed,
    className: "bg-white text-slate-700 ring-slate-300",
  },
};

/**
 * Recruitment Transparency Check: which employer details the message contains
 * and, for version 2 analyses, the penalty points for what is missing.
 *
 * `transparency` is null for analyses saved before this check existed.
 * `headingLevel` sets the level of the "Verification recommendations" heading.
 */
function TransparencyCheck({ transparency, headingLevel = 3 }) {
  if (!transparency) {
    return (
      <p className="flex gap-2 text-sm text-slate-600">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
        Transparency check not available: this analysis was saved before the check was added.
      </p>
    );
  }

  const style = STATUS_STYLES[transparency.status] ?? STATUS_STYLES["Insufficient Information"];
  const StatusIcon = style.icon;
  const Heading = `h${headingLevel}`;
  const hasPoints = typeof transparency.penalty === "number";
  const notAssessed = transparency.assessed === false;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold ring-1 ring-inset ${style.className}`}
        >
          <StatusIcon className="h-4 w-4" aria-hidden="true" />
          {transparency.status}
        </span>
        {hasPoints && (
          <span className="text-sm text-slate-700">
            Transparency penalty:{" "}
            <span className="font-semibold tabular-nums text-slate-900">{transparency.penalty}</span> / 35
          </span>
        )}
      </div>

      <p className="flex gap-2 rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
        {transparency.note}
      </p>

      <ul className="space-y-3">
        {transparency.checks.map((check) => (
          <li key={check.id} className="flex gap-3 text-sm">
            {check.passed ? (
              <Check className="mt-0.5 h-5 w-5 shrink-0 text-sky-700" aria-hidden="true" />
            ) : (
              <X className="mt-0.5 h-5 w-5 shrink-0 text-slate-500" aria-hidden="true" />
            )}
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center justify-between gap-2 font-medium text-slate-900">
                <span>
                  {check.label}
                  <span className="sr-only">: {check.passed ? "found" : "missing"}</span>
                </span>
                {typeof check.points === "number" && !check.passed && (
                  <span className="whitespace-nowrap rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                    {notAssessed ? `not scored (${check.weight} pts)` : `+${check.points} points`}
                  </span>
                )}
              </p>
              <p className="text-slate-600">{check.detail}</p>
            </div>
          </li>
        ))}
      </ul>

      {transparency.recommendations.length > 0 && (
        <div>
          <Heading className="mb-2 text-sm font-semibold text-slate-900">
            Verification recommendations
          </Heading>
          <ul className="list-disc space-y-1.5 pl-5 text-sm text-slate-700 marker:text-primary">
            {transparency.recommendations.map((recommendation) => (
              <li key={recommendation}>{recommendation}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export default TransparencyCheck;
