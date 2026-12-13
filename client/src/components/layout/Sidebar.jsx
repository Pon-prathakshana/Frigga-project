import { NavLink } from "react-router-dom";
import { LayoutDashboard, ScanSearch, History, ShieldCheck, X } from "lucide-react";

const NAV_ITEMS = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/analyze", label: "Analyze Offer", icon: ScanSearch },
  { to: "/history", label: "History", icon: History },
];

/**
 * The navy sidebar with the logo and main navigation.
 * On mobile it is shown inside a drawer, so it can show a close button.
 */
function Sidebar({ onNavigate, onClose }) {
  return (
    <div className="flex h-full flex-col bg-navy text-slate-300">
      {/* Brand */}
      <div className="flex items-center justify-between gap-3 px-6 py-6">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-white">
            <ShieldCheck className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <p className="text-lg font-bold tracking-tight text-white">ScamSense</p>
            <p className="text-xs text-slate-400">Verify before you trust.</p>
          </div>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-2 text-slate-400 hover:bg-navy-light hover:text-white"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav aria-label="Main navigation" className="flex-1 px-3">
        <ul className="space-y-1">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={end}
                onClick={onNavigate}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-primary text-white"
                      : "text-slate-300 hover:bg-navy-light hover:text-white"
                  }`
                }
              >
                <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      {/* Footer note */}
      <div className="m-3 rounded-lg bg-navy-light p-4 text-xs leading-relaxed text-slate-400">
        Results are heuristic and cannot confirm fraud. Always verify offers through official
        channels.
      </div>
    </div>
  );
}

export default Sidebar;
