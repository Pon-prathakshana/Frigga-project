/**
 * One statistic on the dashboard, e.g. "High Risk: 4".
 * iconClass / iconBgClass set the colour of the icon tile.
 */
function StatCard({ label, value, icon: Icon, iconClass, iconBgClass, hint }) {
  return (
    <div className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition-shadow hover:shadow-md sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-600">{label}</p>
          <p className="mt-2 text-3xl font-bold tabular-nums text-slate-900">{value}</p>
        </div>
        <span className={`hidden h-11 w-11 shrink-0 items-center justify-center rounded-lg min-[400px]:flex ${iconBgClass}`}>
          <Icon className={`h-6 w-6 ${iconClass}`} aria-hidden="true" />
        </span>
      </div>
      {hint && <p className="mt-3 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

export default StatCard;
