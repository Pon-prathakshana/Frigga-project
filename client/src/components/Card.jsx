/**
 * White content card with an optional title row.
 *
 * - min-w-0 lets the card shrink inside grid/flex layouts, so wide content
 *   (like a table) can never push the page wider than the screen.
 * - @container lets children adapt to the CARD's width (Tailwind container
 *   queries such as @xl:), not just the screen width.
 */
function Card({ title, icon: Icon, action, className = "", children }) {
  return (
    <section
      className={`@container min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6 ${className}`}
    >
      {(title || action) && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          {title && (
            <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
              {Icon && <Icon className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />}
              {title}
            </h2>
          )}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export default Card;
