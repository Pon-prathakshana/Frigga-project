import { Lightbulb } from "lucide-react";

import Card from "./Card.jsx";
import { SAFETY_TIPS } from "../data/safetyTips.js";

/**
 * Small list of general recruitment safety tips for the dashboard.
 */
function SafetyTips() {
  return (
    <Card title="Recruitment safety tips" icon={Lightbulb}>
      <ul className="space-y-4">
        {SAFETY_TIPS.map(({ icon: Icon, title, text }) => (
          <li key={title} className="flex gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft">
              <Icon className="h-5 w-5 text-primary" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-semibold text-slate-900">{title}</p>
              <p className="text-sm text-slate-600">{text}</p>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}

export default SafetyTips;
