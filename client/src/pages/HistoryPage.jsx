import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, History as HistoryIcon, SearchX, Plus, X } from "lucide-react";

import PageHeader from "../components/PageHeader.jsx";
import Card from "../components/Card.jsx";
import AnalysisTable from "../components/AnalysisTable.jsx";
import AnalysisDetails from "../components/AnalysisDetails.jsx";
import Modal from "../components/Modal.jsx";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import EmptyState from "../components/EmptyState.jsx";
import ErrorMessage from "../components/ErrorMessage.jsx";
import LoadingSpinner from "../components/LoadingSpinner.jsx";
import { Button, ButtonLink } from "../components/Button.jsx";
import { useToast } from "../components/Toast.jsx";
import { getHistory, getAnalysisById, deleteAnalysis } from "../services/api.js";
import { RISK_LEVEL_NAMES } from "../utils/riskLevels.js";
import { filterAnalyses, ALL_RISK_LEVELS } from "../utils/filterAnalyses.js";

const CLOSED_DETAILS = { open: false, loading: false, error: "", analysis: null };

function HistoryPage() {
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  // List
  const [status, setStatus] = useState("loading"); // "loading" | "error" | "ready"
  const [error, setError] = useState("");
  const [analyses, setAnalyses] = useState([]);

  // Search and filter
  const [searchTerm, setSearchTerm] = useState("");
  const [riskFilter, setRiskFilter] = useState(ALL_RISK_LEVELS);

  // Details modal
  const [details, setDetails] = useState(CLOSED_DETAILS);
  // Counts "View" clicks, so a slow, older response can't replace a newer one
  const detailsRequestRef = useRef(0);

  // Delete confirmation
  const [pendingDelete, setPendingDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const loadHistory = useCallback(async () => {
    setStatus("loading");
    setError("");
    try {
      setAnalyses(await getHistory()); // newest first, from the backend
      setStatus("ready");
    } catch (err) {
      setError(err.message);
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  /* ----------------------------- View details ----------------------------- */

  const openDetails = useCallback(async (id) => {
    const requestId = ++detailsRequestRef.current;
    setDetails({ open: true, loading: true, error: "", analysis: null });

    try {
      const analysis = await getAnalysisById(id);
      if (requestId !== detailsRequestRef.current) return; // a newer request started
      setDetails({ open: true, loading: false, error: "", analysis });
    } catch (err) {
      if (requestId !== detailsRequestRef.current) return;
      const message =
        err.status === 404
          ? "This analysis no longer exists. It may have been deleted."
          : err.status === 400
            ? "This link does not point to a valid analysis."
            : err.message;
      setDetails({ open: true, loading: false, error: message, analysis: null });
    }
  }, []);

  // The dashboard links here with ?view=<id> to open a record straight away
  const viewId = searchParams.get("view");
  useEffect(() => {
    if (viewId) openDetails(viewId);
  }, [viewId, openDetails]);

  const closeDetails = () => {
    detailsRequestRef.current++; // ignore any response still on its way
    setDetails(CLOSED_DETAILS);
    if (viewId) setSearchParams({}, { replace: true });
  };

  /* -------------------------------- Delete -------------------------------- */

  const askToDelete = (analysis) => {
    setDeleteError("");
    setPendingDelete(analysis);
  };

  const cancelDelete = () => {
    // Cancelling only closes the dialog - nothing is removed
    setPendingDelete(null);
    setDeleteError("");
  };

  const removeFromList = (id) => {
    setAnalyses((current) => current.filter((analysis) => analysis.id !== id));
  };

  const confirmDelete = async () => {
    if (!pendingDelete || isDeleting) return;

    setIsDeleting(true);
    setDeleteError("");
    try {
      await deleteAnalysis(pendingDelete.id);
      removeFromList(pendingDelete.id);
      setPendingDelete(null);
      showToast("Analysis deleted", "success");
    } catch (err) {
      if (err.status === 404) {
        // Already deleted elsewhere - just remove it from the screen
        removeFromList(pendingDelete.id);
        setPendingDelete(null);
        showToast("This analysis had already been deleted", "info");
      } else {
        // Keep the dialog open and show the error inside it
        setDeleteError(`Could not delete the analysis. ${err.message}`);
      }
    } finally {
      setIsDeleting(false);
    }
  };

  /* ---------------------------- Search & filter --------------------------- */

  const filteredAnalyses = useMemo(
    () => filterAnalyses(analyses, searchTerm, riskFilter),
    [analyses, searchTerm, riskFilter]
  );

  const hasFilters = searchTerm.trim() !== "" || riskFilter !== ALL_RISK_LEVELS;

  const clearFilters = () => {
    setSearchTerm("");
    setRiskFilter(ALL_RISK_LEVELS);
  };

  const analyzeButton = (
    <ButtonLink to="/analyze">
      <Plus className="h-5 w-5" aria-hidden="true" />
      Analyze New Offer
    </ButtonLink>
  );

  return (
    <>
      <PageHeader
        title="Analysis History"
        subtitle="All saved analyses, newest first."
        action={analyzeButton}
      />

      {status === "loading" && <LoadingSpinner size="lg" label="Loading history…" />}

      {status === "error" && (
        <ErrorMessage title="Could not load the history" message={error} onRetry={loadHistory} />
      )}

      {status === "ready" && analyses.length === 0 && (
        <Card>
          <EmptyState
            icon={HistoryIcon}
            title="No analyses saved yet"
            message="Every job offer you analyze is saved here, so you can review or delete it later."
            action={analyzeButton}
          />
        </Card>
      )}

      {status === "ready" && analyses.length > 0 && (
        <Card>
          {/* Search and filter */}
          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="min-w-0 flex-1">
              <label htmlFor="history-search" className="text-sm font-medium text-slate-800">
                Search
              </label>
              <div className="relative mt-1.5">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="history-search"
                  type="search"
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  placeholder="Company name or job title"
                  className="block w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-indigo-200"
                />
              </div>
            </div>

            <div className="sm:w-52">
              <label htmlFor="risk-filter" className="text-sm font-medium text-slate-800">
                Risk level
              </label>
              <select
                id="risk-filter"
                value={riskFilter}
                onChange={(event) => setRiskFilter(event.target.value)}
                className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 shadow-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-indigo-200"
              >
                <option value={ALL_RISK_LEVELS}>All risk levels</option>
                {RISK_LEVEL_NAMES.map((level) => (
                  <option key={level} value={level}>
                    {level}
                  </option>
                ))}
              </select>
            </div>

            {hasFilters && (
              <Button variant="ghost" onClick={clearFilters}>
                <X className="h-4 w-4" aria-hidden="true" />
                Clear filters
              </Button>
            )}
          </div>

          <p className="mb-3 text-sm text-slate-600" aria-live="polite">
            Showing {filteredAnalyses.length} of {analyses.length}{" "}
            {analyses.length === 1 ? "analysis" : "analyses"}
          </p>

          {filteredAnalyses.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title="No analyses match your filters"
              message={
                searchTerm.trim()
                  ? `Nothing matches "${searchTerm.trim()}"${
                      riskFilter !== ALL_RISK_LEVELS ? ` with ${riskFilter}` : ""
                    }. Try another company name or job title.`
                  : `There are no ${riskFilter} analyses yet.`
              }
              action={
                <Button variant="secondary" onClick={clearFilters}>
                  Clear filters
                </Button>
              }
            />
          ) : (
            <AnalysisTable
              analyses={filteredAnalyses}
              caption="Saved analyses"
              onView={(analysis) => openDetails(analysis.id)}
              onDelete={askToDelete}
            />
          )}
        </Card>
      )}

      {/* Details modal */}
      <Modal open={details.open} onClose={closeDetails} title="Analysis details">
        {details.loading && <LoadingSpinner size="lg" label="Loading details…" />}
        {details.error && <ErrorMessage title="Could not load details" message={details.error} />}
        {details.analysis && <AnalysisDetails analysis={details.analysis} />}
      </Modal>

      {/* Delete confirmation */}
      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete analysis?"
        message={`Delete the analysis for "${
          pendingDelete?.companyName || "Unknown company"
        }"? This cannot be undone.`}
        isBusy={isDeleting}
        error={deleteError}
        onConfirm={confirmDelete}
        onCancel={cancelDelete}
      />
    </>
  );
}

export default HistoryPage;
