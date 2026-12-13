import { CircleCheck } from "lucide-react";

/**
 * Bulleted list of safety recommendations.
 */
function RecommendationsList({ recommendations }) {
  return (
    <ul className="space-y-3">
      {recommendations.map((recommendation) => (
        <li key={recommendation} className="flex gap-3 text-sm text-slate-700">
          <CircleCheck className="mt-0.5 h-5 w-5 shrink-0 text-green-600" aria-hidden="true" />
          <span>{recommendation}</span>
        </li>
      ))}
    </ul>
  );
}

export default RecommendationsList;
