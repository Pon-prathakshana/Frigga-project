import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Plus,
  FileSearch,
  ShieldAlert,
  TriangleAlert,
  ShieldCheck,
  PieChart as PieChartIcon,
  Gauge,
  Clock,
  ShieldQuestion,
} from "lucide-react";

import PageHeader from "../components/PageHeader.jsx";
import Card from "../components/Card.jsx";
import StatCard from "../components/StatCard.jsx";
import RiskDistributionChart from "../components/RiskDistributionChart.jsx";
import AnalysisTable from "../components/AnalysisTable.jsx";
import SafetyTips from "../components/SafetyTips.jsx";
import EmptyState from "../components/EmptyState.jsx";
import ErrorMessage from "../components/ErrorMessage.jsx";
import LoadingSpinner from "../components/LoadingSpinner.jsx";
import { ButtonLink } from "../components/Button.jsx";
import { getDashboardStats, getHistory } from "../services/api.js";
import { getRiskLevel } from "../utils/riskLevels.js";

const RECENT_LIMIT = 5;

function DashboardPage() {
  const navigate = useNavigate();

  const [status, setStatus] = useState("loading"); // "loading" | "error" | "ready"
  const [error, setError] = useState("");
  const [stats, setStats] = useState(null);
  const [recent, setRecent] = useState([]);

  // Load the statistics and the latest analyses at the same time
  const loadDashboard = useCallback(async () => {
    setStatus("loading");
    setError("");
    try {
      const [statsData, history] = await Promise.all([getDashboardStats(), getHistory()]);
      setStats(statsData);
      setRecent(history.slice(0, RECENT_LIMIT)); // history is already newest first
      setStatus("ready");
    } catch (err) {
      setError(err.message);
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const analyzeButton = (
    <ButtonLink to="/analyze">
      <Plus className="h-5 w-5" aria-hidden="true" />
      Analyze New Offer
    </ButtonLink>
  );

  return (
    <>
      <PageHeader
        title="Dashboard Overview"
        subtitle="A summary of every job offer you have analyzed with ScamSense."
        action={analyzeButton}
      />

      {status === "loading" && <LoadingSpinner size="lg" label="Loading dashboard…" />}

      {status === "error" && (
        <ErrorMessage title="Could not load the dashboard" message={error} onRetry={loadDashboard} />
      )}

      {status === "ready" && stats && (
        <div className="space-y-6">
          {/* Statistics */}
          <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            <StatCard
              label="Total Analyses"
              value={stats.totalAnalyses}
              icon={FileSearch}
              iconClass="text-primary"
              iconBgClass="bg-primary-soft"
            />
            <StatCard
              label="High Risk"
              value={stats.highRiskCount}
              icon={ShieldAlert}
              iconClass="text-red-600"
              iconBgClass="bg-red-50"
            />
            <StatCard
              label="Moderate Risk"
              value={stats.moderateRiskCount}
              icon={TriangleAlert}
              iconClass="text-amber-600"
              iconBgClass="bg-amber-50"
            />
            <StatCard
              label="Low Risk"
              value={stats.lowRiskCount}
              icon={ShieldCheck}
              iconClass="text-green-600"
              iconBgClass="bg-green-50"
            />
          </div>

          {stats.totalAnalyses === 0 ? (
            <Card>
              <EmptyState
                icon={ShieldQuestion}
                title="No analyses yet"
                message="Paste a recruitment message to check it for common scam warning signs. Your results will appear here."
                action={analyzeButton}
              />
            </Card>
          ) : (
            <>
              {/* Chart + average score */}
              <div className="grid gap-6 lg:grid-cols-3">
                <Card title="Risk distribution" icon={PieChartIcon} className="lg:col-span-2">
                  <RiskDistributionChart
                    high={stats.highRiskCount}
                    moderate={stats.moderateRiskCount}
                    low={stats.lowRiskCount}
                  />
                </Card>

                <AverageScoreCard average={stats.averageRiskScore} />
              </div>

              {/* Recent analyses + tips */}
              <div className="grid gap-6 lg:grid-cols-3">
                <Card
                  title="Recent analyses"
                  icon={Clock}
                  className="lg:col-span-2"
                  action={
                    <ButtonLink to="/history" variant="ghost" className="px-3 py-1.5">
                      View all
                    </ButtonLink>
                  }
                >
                  <AnalysisTable
                    analyses={recent}
                    caption="Latest five analyses"
                    onView={(analysis) => navigate(`/history?view=${analysis.id}`)}
                  />
                </Card>

                <SafetyTips />
              </div>
            </>
          )}

          {stats.totalAnalyses === 0 && <SafetyTips />}
        </div>
      )}
    </>
  );
}

// Average risk score with its matching risk level
function AverageScoreCard({ average }) {
  const level = getRiskLevel(average);

  return (
    <Card title="Average risk score" icon={Gauge}>
      <div className="flex h-full flex-col justify-center pb-4">
        <p className="text-5xl font-bold tabular-nums text-slate-900">
          {average}
          <span className="text-xl font-medium text-slate-400"> / 100</span>
        </p>
        <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
          <div
            className="h-full rounded-full bg-primary"
            style={{ width: `${Math.min(100, Math.max(0, average))}%` }}
          />
        </div>
        <p className="mt-3 text-sm text-slate-600">
          On average, analyzed offers fall in the <span className="font-semibold">{level}</span>{" "}
          range.
        </p>
      </div>
    </Card>
  );
}

export default DashboardPage;
