import Analysis from "../models/Analysis.js";
import { logError } from "../utils/logger.js";

/**
 * GET /api/dashboard/stats
 * Totals per risk level and the average risk score.
 */
export const getDashboardStats = async (req, res) => {
  try {
    // One database query that groups ALL analyses together and counts them.
    const [stats] = await Analysis.aggregate([
      {
        $group: {
          _id: null,
          totalAnalyses: { $sum: 1 },
          highRiskCount: { $sum: { $cond: [{ $eq: ["$riskLevel", "High Risk"] }, 1, 0] } },
          moderateRiskCount: { $sum: { $cond: [{ $eq: ["$riskLevel", "Moderate Risk"] }, 1, 0] } },
          lowRiskCount: { $sum: { $cond: [{ $eq: ["$riskLevel", "Low Risk"] }, 1, 0] } },
          averageRiskScore: { $avg: "$riskScore" },
        },
      },
    ]);

    // With no analyses saved yet, the aggregation returns nothing.
    const data = {
      totalAnalyses: stats?.totalAnalyses ?? 0,
      highRiskCount: stats?.highRiskCount ?? 0,
      moderateRiskCount: stats?.moderateRiskCount ?? 0,
      lowRiskCount: stats?.lowRiskCount ?? 0,
      // Rounded to 1 decimal place, e.g. 42.5
      averageRiskScore: stats ? Math.round(stats.averageRiskScore * 10) / 10 : 0,
    };

    return res.status(200).json({ success: true, data });
  } catch (error) {
    logError("Error loading dashboard stats", error);
    return res.status(500).json({
      success: false,
      message: "Something went wrong while loading the dashboard stats",
    });
  }
};
