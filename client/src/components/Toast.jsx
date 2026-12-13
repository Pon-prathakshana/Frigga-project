import { createContext, useCallback, useContext, useRef, useState } from "react";
import { CircleCheck, CircleAlert, Info, X } from "lucide-react";

/**
 * Small notification messages ("toasts") shown in the corner of the screen.
 *
 * Usage:
 *   const { showToast } = useToast();
 *   showToast("Analysis deleted", "success");
 */
const ToastContext = createContext(null);

const TOAST_STYLES = {
  success: { icon: CircleCheck, iconClass: "text-green-600" },
  error: { icon: CircleAlert, iconClass: "text-red-600" },
  info: { icon: Info, iconClass: "text-primary" },
};

const AUTO_HIDE_MS = 4000;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(1);

  const dismissToast = useCallback((id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const showToast = useCallback(
    (message, type = "success") => {
      const id = nextId.current++;
      setToasts((current) => [...current, { id, message, type }]);
      setTimeout(() => dismissToast(id), AUTO_HIDE_MS);
    },
    [dismissToast]
  );

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}

      {/* One live region: screen readers announce each new message once */}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2"
      >
        {toasts.map((toast) => {
          const { icon: Icon, iconClass } = TOAST_STYLES[toast.type] ?? TOAST_STYLES.info;
          return (
            <div
              key={toast.id}
              className="pointer-events-auto flex items-start gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-lg"
            >
              <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${iconClass}`} aria-hidden="true" />
              <p className="flex-1 text-sm font-medium text-slate-800">{toast.message}</p>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                className="rounded p-0.5 text-slate-400 hover:text-slate-700"
                aria-label="Dismiss notification"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used inside <ToastProvider>");
  }
  return context;
}
