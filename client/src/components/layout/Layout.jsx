import { Suspense, useEffect, useRef, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { Menu, ShieldCheck } from "lucide-react";

import Sidebar from "./Sidebar.jsx";
import LoadingSpinner from "../LoadingSpinner.jsx";

// Same breakpoint as Tailwind's "lg" (1024px): from here the sidebar is always visible
const DESKTOP_QUERY = "(min-width: 1024px)";

/**
 * Page frame used by every page.
 * - Desktop (lg and up): fixed sidebar on the left.
 * - Tablet and mobile: top bar with a menu button that opens the sidebar
 *   as a drawer. The drawer is a native <dialog>, which keeps keyboard focus
 *   inside it, closes with Escape and returns focus to the menu button.
 */
function Layout() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const drawerRef = useRef(null);
  const location = useLocation();

  // Open / close the native dialog when the state changes
  useEffect(() => {
    const drawer = drawerRef.current;
    if (!drawer) return;

    if (isMenuOpen && !drawer.open) drawer.showModal();
    if (!isMenuOpen && drawer.open) drawer.close();
  }, [isMenuOpen]);

  // Close the drawer when the page changes
  useEffect(() => {
    setIsMenuOpen(false);
  }, [location.pathname]);

  // Close the drawer if the window becomes wide enough for the desktop sidebar
  useEffect(() => {
    const media = window.matchMedia(DESKTOP_QUERY);
    const handleChange = (event) => {
      if (event.matches) setIsMenuOpen(false);
    };
    media.addEventListener("change", handleChange);
    return () => media.removeEventListener("change", handleChange);
  }, []);

  // Clicking the dark area outside the drawer closes it
  const handleDrawerClick = (event) => {
    if (event.target === drawerRef.current) setIsMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-page">
      {/* Lets keyboard users jump straight to the page content */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary focus:shadow-lg"
      >
        Skip to content
      </a>

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 hidden w-64 lg:block">
        <Sidebar />
      </aside>

      {/* Tablet / mobile top bar */}
      <header className="sticky top-0 z-30 flex items-center gap-3 bg-navy px-4 py-3 lg:hidden">
        <button
          type="button"
          onClick={() => setIsMenuOpen(true)}
          className="rounded-md p-2 text-slate-300 hover:bg-navy-light hover:text-white"
          aria-label="Open navigation menu"
          aria-expanded={isMenuOpen}
          aria-controls="mobile-navigation"
        >
          <Menu className="h-6 w-6" aria-hidden="true" />
        </button>
        <span className="flex items-center gap-2 font-bold text-white">
          <ShieldCheck className="h-6 w-6 text-indigo-300" aria-hidden="true" />
          ScamSense
        </span>
      </header>

      {/* Tablet / mobile drawer */}
      <dialog
        ref={drawerRef}
        id="mobile-navigation"
        aria-label="Navigation menu"
        onClose={() => setIsMenuOpen(false)}
        onClick={handleDrawerClick}
        className="m-0 h-full max-h-none w-72 max-w-[85vw] bg-transparent p-0 shadow-xl lg:hidden"
      >
        <Sidebar onNavigate={() => setIsMenuOpen(false)} onClose={() => setIsMenuOpen(false)} />
      </dialog>

      {/* Page content. min-w-0 stops wide content from widening the page. */}
      <main id="main-content" tabIndex={-1} className="min-w-0 outline-none lg:pl-64">
        <div className="mx-auto min-w-0 max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {/* Pages are lazy-loaded; show a spinner while one downloads */}
          <Suspense fallback={<LoadingSpinner size="lg" label="Loading page…" />}>
            <Outlet />
          </Suspense>
        </div>
      </main>
    </div>
  );
}

export default Layout;
