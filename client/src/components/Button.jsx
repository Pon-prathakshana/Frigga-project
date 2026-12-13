import { Link } from "react-router-dom";

/**
 * Shared button styles so every button in the app looks consistent.
 * Use <Button> for actions and <ButtonLink> for navigation.
 */
const BASE =
  "inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold " +
  "transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-60";

const VARIANTS = {
  primary: "bg-primary text-white shadow-sm hover:bg-primary-hover",
  secondary: "bg-white text-slate-700 ring-1 ring-inset ring-slate-300 hover:bg-slate-50",
  danger: "bg-red-600 text-white shadow-sm hover:bg-red-700",
  ghost: "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
};

export function buttonClasses(variant = "primary", extra = "") {
  return `${BASE} ${VARIANTS[variant]} ${extra}`;
}

export function Button({ variant = "primary", className = "", type = "button", ...props }) {
  return <button type={type} className={buttonClasses(variant, className)} {...props} />;
}

export function ButtonLink({ variant = "primary", className = "", ...props }) {
  return <Link className={buttonClasses(variant, className)} {...props} />;
}
