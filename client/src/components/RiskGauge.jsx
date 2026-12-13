import { getRiskStyle } from "../utils/riskLevels.js";

/**
 * Circular gauge showing a score out of 100.
 *
 * It is an SVG with two circles: a grey track, and a coloured arc on top whose
 * length is set with strokeDasharray / strokeDashoffset.
 */
function RiskGauge({ score, riskLevel, size = 160 }) {
  const safeScore = Math.min(100, Math.max(0, Number(score) || 0));
  const style = getRiskStyle(riskLevel);

  const strokeWidth = 12;
  const radius = 50 - strokeWidth / 2; // drawn in a 100 x 100 box
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - safeScore / 100);

  return (
    <div
      className="relative inline-flex items-center justify-center"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`Risk score ${safeScore} out of 100, ${style.label}`}
    >
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
        {/* Track */}
        <circle cx="50" cy="50" r={radius} fill="none" stroke="#E2E8F0" strokeWidth={strokeWidth} />
        {/* Score arc */}
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke={style.chartColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="motion-safe:transition-[stroke-dashoffset] motion-safe:duration-700"
        />
      </svg>

      {/* Score in the middle */}
      <div className="absolute inset-0 flex flex-col items-center justify-center" aria-hidden="true">
        <span className="text-4xl font-bold tabular-nums text-slate-900">{safeScore}</span>
        <span className="text-xs font-medium text-slate-500">out of 100</span>
      </div>
    </div>
  );
}

export default RiskGauge;
