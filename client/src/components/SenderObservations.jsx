import { Info, TriangleAlert, Mail, Globe } from "lucide-react";

/**
 * Email and website observations from the offline sender/URL analysis.
 * Domains are only present in the live result (they are not stored).
 * Nothing here verifies an employer.
 */
function SenderObservations({ senderAnalysis }) {
  if (!senderAnalysis) {
    return (
      <p className="flex gap-2 text-sm text-slate-600">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
        Email and URL observations are not available: this analysis was saved before the check was
        added.
      </p>
    );
  }

  const { observations = [], emailDomain, websiteDomain } = senderAnalysis;

  return (
    <div className="space-y-4">
      {(emailDomain || websiteDomain) && (
        <dl className="grid gap-2 text-sm @md:grid-cols-2">
          {emailDomain && <DomainRow icon={Mail} label="Recruiter email domain" value={emailDomain} />}
          {websiteDomain && <DomainRow icon={Globe} label="Website domain" value={websiteDomain} />}
        </dl>
      )}

      {observations.length > 0 && (
        <ul className="space-y-3">
          {observations.map((item) => {
            const isWarning = item.severity === "warning";
            const Icon = isWarning ? TriangleAlert : Info;
            return (
              <li key={item.code} className="flex gap-3 text-sm">
                <Icon
                  className={`mt-0.5 h-5 w-5 shrink-0 ${isWarning ? "text-amber-600" : "text-slate-500"}`}
                  aria-hidden="true"
                />
                <p className="text-slate-700">
                  <span className="sr-only">{isWarning ? "Warning: " : "Note: "}</span>
                  {item.message}
                </p>
              </li>
            );
          })}
        </ul>
      )}

      <p className="text-xs text-slate-500">
        Offline check only: no link or website was opened. These observations cannot confirm that an
        employer or website is genuine.
      </p>
    </div>
  );
}

function DomainRow({ icon: Icon, label, value }) {
  return (
    <div className="flex min-w-0 items-center gap-2 rounded-lg bg-slate-50 px-3 py-2">
      <Icon className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
      <dt className="text-slate-600">{label}:</dt>
      <dd className="min-w-0 break-all font-medium text-slate-900">{value}</dd>
    </div>
  );
}

export default SenderObservations;
