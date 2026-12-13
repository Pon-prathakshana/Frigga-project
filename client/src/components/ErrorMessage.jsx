import { CircleAlert, RefreshCw } from "lucide-react";

import { Button } from "./Button.jsx";

/**
 * Error box with an optional "Try again" button.
 */
function ErrorMessage({ title = "Something went wrong", message, onRetry }) {
  return (
    <div className="rounded-xl border border-red-200 bg-red-50 p-5" role="alert">
      <div className="flex gap-3">
        <CircleAlert className="mt-0.5 h-5 w-5 shrink-0 text-red-600" aria-hidden="true" />
        <div className="flex-1">
          <h3 className="font-semibold text-red-800">{title}</h3>
          {message && <p className="mt-1 text-sm text-red-700">{message}</p>}
          {onRetry && (
            <Button variant="secondary" onClick={onRetry} className="mt-4">
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Try again
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

export default ErrorMessage;
