import { Info } from "lucide-react";

/**
 * Shows the backend's disclaimer text in an info box.
 */
function Disclaimer({ text }) {
  if (!text) return null;

  return (
    <div className="flex gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
      <Info className="mt-0.5 h-5 w-5 shrink-0 text-slate-500" aria-hidden="true" />
      <p>
        <span className="font-semibold text-slate-800">Disclaimer: </span>
        {text}
      </p>
    </div>
  );
}

export default Disclaimer;
