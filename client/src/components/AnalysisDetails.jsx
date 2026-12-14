import { Building2, Briefcase, CalendarClock, Lock } from "lucide-react";

import RiskGauge from "./RiskGauge.jsx";
import RiskBadge from "./RiskBadge.jsx";
import WarningCard from "./WarningCard.jsx";
import TransparencyCheck from "./TransparencyCheck.jsx";
import SampleContentBadge from "./SampleContentBadge.jsx";
import ScoreBreakdown from "./ScoreBreakdown.jsx";
import SenderObservations from "./SenderObservations.jsx";
import { NO_INDICATORS_TEXT, NO_INDICATORS_TITLE } from "../utils/scoreBreakdown.js";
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
          <div className="flex flex-wrap justify-center gap-2 sm:justify-start">
            <RiskBadge riskLevel={analysis.riskLevel} size="lg" />
            {analysis.isSampleContent && <SampleContentBadge />}
          </div>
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

      {/* How the score was calculated (version 1 records show a short note) */}
      <section className="@container">
        <h3 className="mb-3 font-semibold text-slate-900">Analysis breakdown</h3>
        <ScoreBreakdown analysis={analysis} />
      </section>

      {/* Recruitment Transparency Check: employer information completeness */}
      <section>
        <h3 className="mb-3 font-semibold text-slate-900">Recruitment Transparency Check</h3>
        <TransparencyCheck transparency={analysis.transparency} headingLevel={4} />
      </section>

      {/* Offline email and URL observations (domains are not stored) */}
      <section className="@container">
        <h3 className="mb-3 font-semibold text-slate-900">Email and URL observations</h3>
        <SenderObservations senderAnalysis={analysis.senderAnalysis} />
      </section>

      {/* Warnings */}
      <section>
        <h3 className="mb-3 font-semibold text-slate-900">Warning signs</h3>
        {warningCount === 0 ? (
          <p className="text-sm text-slate-600">
            <span className="font-semibold text-slate-900">{NO_INDICATORS_TITLE}.</span>{" "}
            {NO_INDICATORS_TEXT}
          </p>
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
