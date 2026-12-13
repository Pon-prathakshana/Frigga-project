import { LoaderCircle } from "lucide-react";

/**
 * Spinning loader icon, optionally with a text label.
 */
function LoadingSpinner({ size = "md", label, className = "" }) {
  const sizeClass = size === "sm" ? "h-4 w-4" : size === "lg" ? "h-8 w-8" : "h-6 w-6";

  if (!label) {
    return (
      <LoaderCircle className={`${sizeClass} motion-safe:animate-spin ${className}`} aria-hidden="true" />
    );
  }

  return (
    <div
      className="flex flex-col items-center justify-center gap-3 py-16 text-slate-500"
      role="status"
    >
      <LoaderCircle className={`${sizeClass} motion-safe:animate-spin text-primary ${className}`} aria-hidden="true" />
      <p className="text-sm">{label}</p>
    </div>
  );
}

export default LoadingSpinner;
