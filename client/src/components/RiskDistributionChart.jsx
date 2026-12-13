import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";

import { RISK_LEVELS } from "../utils/riskLevels.js";

// Small tooltip shown when hovering a donut segment
function ChartTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const { name, value, percent } = payload[0].payload;

  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm shadow-md">
      <p className="font-semibold text-slate-900">{name}</p>
      <p className="text-slate-600">
        {value} {value === 1 ? "analysis" : "analyses"} ({percent}%)
      </p>
    </div>
  );
}

/**
 * Donut chart of how many analyses fall into each risk level.
 * Props: high, moderate, low (counts from the backend).
 */
function RiskDistributionChart({ high, moderate, low }) {
  const total = high + moderate + low;

  const data = [
    { key: "High Risk", value: high },
    { key: "Moderate Risk", value: moderate },
    { key: "Low Risk", value: low },
  ].map((item) => ({
    ...item,
    name: RISK_LEVELS[item.key].label,
    color: RISK_LEVELS[item.key].chartColor,
    percent: total ? Math.round((item.value / total) * 100) : 0,
  }));

  return (
    // Side by side when the card is wide enough, stacked otherwise (container query)
    <div className="flex min-w-0 flex-col items-center gap-6 @md:flex-row @md:justify-center">
      {/* Donut with the total in the middle (fixed-size box, so Recharts always has a size) */}
      <div className="relative h-48 w-48 shrink-0 @lg:h-52 @lg:w-52">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius="62%"
              outerRadius="100%"
              startAngle={90}
              endAngle={-270}
              stroke="#FFFFFF"
              strokeWidth={2}
              isAnimationActive={false}
            >
              {data.map((item) => (
                <Cell key={item.key} fill={item.color} />
              ))}
            </Pie>
            <Tooltip content={<ChartTooltip />} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-bold tabular-nums text-slate-900">{total}</span>
          <span className="text-xs font-medium text-slate-500">analyses</span>
        </div>
      </div>

      {/* Legend: label, icon, count and percentage (never colour alone) */}
      <ul className="w-full min-w-0 max-w-xs space-y-3">
        {data.map((item) => {
          const Icon = RISK_LEVELS[item.key].icon;
          return (
            <li key={item.key} className="flex items-center justify-between gap-3 text-sm">
              <span className="flex items-center gap-2 text-slate-700">
                <span
                  className="h-3 w-3 shrink-0 rounded-sm"
                  style={{ backgroundColor: item.color }}
                  aria-hidden="true"
                />
                <Icon className={`h-4 w-4 ${RISK_LEVELS[item.key].iconClass}`} aria-hidden="true" />
                {item.name}
              </span>
              <span className="tabular-nums text-slate-900">
                <span className="font-semibold">{item.value}</span>
                <span className="ml-1 text-slate-500">({item.percent}%)</span>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default RiskDistributionChart;
