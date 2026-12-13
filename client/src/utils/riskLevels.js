import { ShieldAlert, ShieldCheck, TriangleAlert } from "lucide-react";

/**
 * One place for everything that depends on the risk level:
 * the label, the icon and the colours used by badges, cards and charts.
 * Colour is never used alone - every level also has a text label and an icon.
 */
export const RISK_LEVELS = {
  "High Risk": {
    label: "High Risk",
    shortLabel: "High",
    icon: ShieldAlert,
    chartColor: "#DC2626", // red-600
    badgeClass: "bg-red-50 text-red-700 ring-red-600/20",
    textClass: "text-red-700",
    softClass: "bg-red-50",
    iconClass: "text-red-600",
  },
  "Moderate Risk": {
    label: "Moderate Risk",
    shortLabel: "Moderate",
    icon: TriangleAlert,
    chartColor: "#F59E0B", // amber-500
    badgeClass: "bg-amber-50 text-amber-800 ring-amber-600/20",
    textClass: "text-amber-700",
    softClass: "bg-amber-50",
    iconClass: "text-amber-600",
  },
  "Low Risk": {
    label: "Low Risk",
    shortLabel: "Low",
    icon: ShieldCheck,
    chartColor: "#16A34A", // green-600
    badgeClass: "bg-green-50 text-green-700 ring-green-600/20",
    textClass: "text-green-700",
    softClass: "bg-green-50",
    iconClass: "text-green-600",
  },
};

export const RISK_LEVEL_NAMES = Object.keys(RISK_LEVELS);

// Same thresholds as the backend: 0-29 Low, 30-59 Moderate, 60-100 High.
// Used to describe the dashboard's average score.
export function getRiskLevel(score) {
  if (score >= 60) return "High Risk";
  if (score >= 30) return "Moderate Risk";
  return "Low Risk";
}

// Returns the style for a level, falling back to "Low Risk" for unknown values
export function getRiskStyle(riskLevel) {
  return RISK_LEVELS[riskLevel] ?? RISK_LEVELS["Low Risk"];
}
