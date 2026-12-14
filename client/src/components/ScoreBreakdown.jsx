import { Calculator, FileExclamationPoint, ClipboardList, Gauge, Clock } from "lucide-react";

import { getRiskStyle } from "../utils/riskLevels.js";
import { getScoreBreakdown, MAX_TRANSPARENCY_PENALTY } from "../utils/scoreBreakdown.js";

/**
 * Explains how the overall score was calculated:
 *   overall = suspicious content + transparency penalty (max 100)
 * Older (version 1) records are shown as saved, with a short note.
 */
function ScoreBreakdown({ analysis }) {
  const breakdown = getScoreBreakdown(analysis);

  if (!breakdown.hasBreakdown) {
    return (
      <p className="flex gap-2 rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
        <Clock className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
        <span>
          Scored with version 1 (suspicious content only, before the transparency penalty and
          sender checks were added). This saved score has not been recalculated.
        </span>
      </p>
    );
  }

  const overallStyle = getRiskStyle(analysis.riskLevel);

  return (
    <div className="space-y-4">
      <dl className="grid gap-3 @lg:grid-cols-3">
        <ScoreTile
          icon={Gauge}
          label="Overall risk score"
          value={breakdown.overall}
          max={100}
          valueClass={overallStyle.textClass}
          hint={overallStyle.label}
        />
        <ScoreTile
          icon={FileExclamationPoint}
          label="Suspicious content"
          value={breakdown.suspiciousContent}
          max={100}
          hint="Wording and links that match known scam patterns"
        />
        <ScoreTile
          icon={ClipboardList}
          label="Transparency penalty"
          value={breakdown.transparencyPenalty}
          max={MAX_TRANSPARENCY_PENALTY}
          hint="Missing employer information"
        />
      </dl>

      <p className="flex flex-wrap items-center gap-2 rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
        <Calculator className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
        <span>
          Overall = suspicious content ({breakdown.suspiciousContent}) + transparency penalty (
          {breakdown.transparencyPenalty}){breakdown.capped ? ", capped at 100" : ""} ={" "}
          <span className="font-semibold text-slate-900">{breakdown.overall}</span>
        </span>
      </p>

      <p className="text-sm text-slate-600">
        Transparency points reflect <strong className="font-semibold">uncertainty</strong> caused by
        missing employer information. They do not indicate confirmed fraud.
      </p>
    </div>
  );
}

function ScoreTile({ icon: Icon, label, value, max, hint, valueClass = "text-slate-900" }) {
  return (
    <div className="min-w-0 rounded-lg border border-slate-200 p-3 sm:p-4">
      <dt className="flex items-center gap-2 text-sm font-medium text-slate-600">
        <Icon className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
        {label}
      </dt>
      <dd className="mt-1">
        <span className={`text-2xl font-bold tabular-nums ${valueClass}`}>{value}</span>
        <span className="text-sm text-slate-500"> / {max}</span>
        {hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
      </dd>
    </div>
  );
}

export default ScoreBreakdown;
