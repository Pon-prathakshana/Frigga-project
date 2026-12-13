import { Building2, Briefcase, CalendarClock, Lock } from "lucide-react";

import RiskGauge from "./RiskGauge.jsx";
import RiskBadge from "./RiskBadge.jsx";
import WarningCard from "./WarningCard.jsx";
import RecommendationsList from "./RecommendationsList.jsx";
import Disclaimer from "./Disclaimer.jsx";
import { formatDateTime } from "../utils/formatDate.js";

/**
 * Full details of a saved analysis (used in the History modal).
 * The original job description is not stored, so it cannot be shown here.
 */
function AnalysisDetails({ analysis }) {
  const warningCount = analysis.warnings.length;

  return (
    <div className="space-y-6">
      {/* Summary */}
      <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
        <RiskGauge score={analysis.riskScore} riskLevel={analysis.riskLevel} size={128} />
        <div className="space-y-3 text-center sm:text-left">
          <RiskBadge riskLevel={analysis.riskLevel} size="lg" />
          <p className="text-sm font-medium text-slate-700">
            {warningCount} warning {warningCount === 1 ? "sign" : "signs"} detected
          </p>
          <dl className="space-y-1.5 text-sm text-slate-600">
            <DetailRow icon={Building2} label="Company" value={analysis.companyName || "Not provided"} />
            <DetailRow icon={Briefcase} label="Job title" value={analysis.jobTitle || "Not provided"} />
            <DetailRow icon={CalendarClock} label="Analyzed" value={formatDateTime(analysis.createdAt)} />
          </dl>
        </div>
      </div>

      <p className="flex gap-2 rounded-lg bg-primary-soft p-3 text-sm text-indigo-900">
        <Lock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        For privacy, the original job description is not stored, and sensitive values in matched
        phrases are redacted.
      </p>

      {/* Warnings */}
      <section>
        <h3 className="mb-3 font-semibold text-slate-900">Warning signs</h3>
        {warningCount === 0 ? (
          <p className="text-sm text-slate-600">No warning signs were detected in this offer.</p>
        ) : (
          <div className="space-y-3">
            {analysis.warnings.map((warning) => (
              <WarningCard key={warning.rule} warning={warning} headingLevel={4} />
            ))}
          </div>
        )}
      </section>

      {/* Recommendations */}
      <section>
        <h3 className="mb-3 font-semibold text-slate-900">Safety recommendations</h3>
        <RecommendationsList recommendations={analysis.recommendations} />
      </section>

      <Disclaimer text={analysis.disclaimer} />
    </div>
  );
}

function DetailRow({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center justify-center gap-2 sm:justify-start">
      <Icon className="h-4 w-4 text-slate-400" aria-hidden="true" />
      <dt className="sr-only">{label}</dt>
      <dd className="break-all">{value}</dd>
    </div>
  );
}

export default AnalysisDetails;
