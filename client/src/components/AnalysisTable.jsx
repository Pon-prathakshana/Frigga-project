import { Eye, Trash2 } from "lucide-react";

import RiskBadge from "./RiskBadge.jsx";
import { formatDateTime } from "../utils/formatDate.js";

// Shows a placeholder when the company or job title was left empty
function displayName(value, fallback) {
  return value?.trim() ? value : fallback;
}

/**
 * List of analyses that adapts to the width of the card it is in
 * (container queries, set up by <Card>):
 * - narrow card (< 36rem): stacked cards
 * - wider card: a table; the Date column appears when there is room for it
 *
 * The action column is always visible. onView is required; onDelete is
 * optional (the dashboard only shows "View").
 */
function AnalysisTable({ analyses, onView, onDelete, caption = "Analyses" }) {
  return (
    <>
      {/* Table (wide cards) */}
      <div className="hidden @xl:block">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
              <th scope="col" className="py-3 pr-4 font-semibold">Company / job title</th>
              <th scope="col" className="py-3 pr-4 text-right font-semibold">Score</th>
              <th scope="col" className="py-3 pr-4 font-semibold">Risk level</th>
              <th scope="col" className="hidden py-3 pr-4 font-semibold @3xl:table-cell">Date</th>
              <th scope="col" className="py-3 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {analyses.map((analysis) => (
              <tr key={analysis.id} className="align-middle transition-colors hover:bg-slate-50">
                <td className="py-3 pr-4">
                  <p className="break-words font-medium text-slate-900">
                    {displayName(analysis.companyName, "Unknown company")}
                  </p>
                  <p className="break-words text-slate-600">
                    {displayName(analysis.jobTitle, "Untitled role")}
                  </p>
                  {/* Date shown here when the Date column is hidden */}
                  <p className="mt-0.5 text-xs text-slate-500 @3xl:hidden">
                    {formatDateTime(analysis.createdAt)}
                  </p>
                </td>
                <td className="whitespace-nowrap py-3 pr-4 text-right font-semibold tabular-nums text-slate-900">
                  {analysis.riskScore}
                  <span className="font-normal text-slate-500">/100</span>
                </td>
                <td className="py-3 pr-4">
                  <RiskBadge riskLevel={analysis.riskLevel} />
                </td>
                <td className="hidden whitespace-nowrap py-3 pr-4 text-slate-600 @3xl:table-cell">
                  {formatDateTime(analysis.createdAt)}
                </td>
                <td className="whitespace-nowrap py-3 text-right">
                  <RowActions analysis={analysis} onView={onView} onDelete={onDelete} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Cards (narrow cards / phones) */}
      <ul className="space-y-3 @xl:hidden">
        {analyses.map((analysis) => (
          <li key={analysis.id} className="rounded-lg border border-slate-200 p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <p className="break-words font-semibold text-slate-900">
                  {displayName(analysis.companyName, "Unknown company")}
                </p>
                <p className="break-words text-sm text-slate-600">
                  {displayName(analysis.jobTitle, "Untitled role")}
                </p>
              </div>
              <RiskBadge riskLevel={analysis.riskLevel} />
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="text-slate-600">
                <span className="font-semibold tabular-nums text-slate-900">{analysis.riskScore}</span>
                /100 · {formatDateTime(analysis.createdAt)}
              </span>
              <RowActions analysis={analysis} onView={onView} onDelete={onDelete} />
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

// "View" and (optionally) "Delete" buttons for one analysis
function RowActions({ analysis, onView, onDelete }) {
  const name = displayName(analysis.companyName, "this analysis");

  return (
    <div className="inline-flex items-center gap-1">
      <button
        type="button"
        onClick={() => onView(analysis)}
        className="inline-flex min-h-9 items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium text-primary transition-colors hover:bg-primary-soft"
        aria-label={`View details for ${name}`}
      >
        <Eye className="h-4 w-4" aria-hidden="true" />
        View
      </button>
      {onDelete && (
        <button
          type="button"
          onClick={() => onDelete(analysis)}
          className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-red-50 hover:text-red-700"
          aria-label={`Delete analysis for ${name}`}
          title="Delete"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

export default AnalysisTable;
