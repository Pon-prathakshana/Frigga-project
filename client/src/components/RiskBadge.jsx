import { getRiskStyle } from "../utils/riskLevels.js";

/**
 * Coloured pill with an icon and the risk level text,
 * so the level is never shown by colour alone.
 */
function RiskBadge({ riskLevel, size = "sm" }) {
  const style = getRiskStyle(riskLevel);
  const Icon = style.icon;
  const sizeClass = size === "lg" ? "px-3 py-1.5 text-sm" : "px-2.5 py-1 text-xs";

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full font-semibold ring-1 ring-inset ${style.badgeClass} ${sizeClass}`}
    >
      <Icon className={size === "lg" ? "h-4 w-4" : "h-3.5 w-3.5"} aria-hidden="true" />
      {style.label}
    </span>
  );
}

export default RiskBadge;
