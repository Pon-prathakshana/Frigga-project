import { lazy } from "react";
import { Routes, Route } from "react-router-dom";

import Layout from "./components/layout/Layout.jsx";

// Each page is loaded only when it is first opened ("code splitting").
// This keeps the first download small: e.g. the chart library is only
// needed by the dashboard. Layout shows a spinner (Suspense) while a page loads.
const DashboardPage = lazy(() => import("./pages/DashboardPage.jsx"));
const AnalyzePage = lazy(() => import("./pages/AnalyzePage.jsx"));
const HistoryPage = lazy(() => import("./pages/HistoryPage.jsx"));
const NotFoundPage = lazy(() => import("./pages/NotFoundPage.jsx"));

function App() {
  return (
    <Routes>
      {/* Every page is shown inside the Layout (sidebar + content area) */}
      <Route element={<Layout />}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/analyze" element={<AnalyzePage />} />
        <Route path="/history" element={<HistoryPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}

export default App;
