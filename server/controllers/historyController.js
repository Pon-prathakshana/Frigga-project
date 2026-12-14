import mongoose from "mongoose";

import Analysis, { toAnalysisResponse } from "../models/Analysis.js";
import { logError } from "../utils/logger.js";

/**
 * A MongoDB ObjectId is exactly 24 hexadecimal characters.
 * (mongoose.isValidObjectId alone also accepts any 12-character string.)
 */
export function isValidAnalysisId(id) {
  return typeof id === "string" && /^[a-f0-9]{24}$/i.test(id) && mongoose.isValidObjectId(id);
}

// Sends the same 500 response for every database error.
function sendDatabaseError(res, error, action) {
  logError(`Error while ${action}`, error);
  return res.status(500).json({
    success: false,
    message: `Something went wrong while ${action}`,
  });
}

// Sends 400 for IDs that are not valid MongoDB ObjectIds.
function sendInvalidId(res) {
  return res.status(400).json({ success: false, message: "Invalid analysis ID" });
}

function sendNotFound(res) {
  return res.status(404).json({ success: false, message: "Analysis not found" });
}

/**
 * GET /api/history
 * All saved analyses, newest first.
 */
export const getHistory = async (req, res) => {
  try {
    const analyses = await Analysis.find().sort({ createdAt: -1, _id: -1 });

    return res.status(200).json({
      success: true,
      count: analyses.length,
      data: analyses.map(toAnalysisResponse),
    });
  } catch (error) {
    return sendDatabaseError(res, error, "loading the analysis history");
  }
};

/**
 * GET /api/history/:id
 * One saved analysis.
 */
export const getHistoryById = async (req, res) => {
  const { id } = req.params;

  if (!isValidAnalysisId(id)) {
    return sendInvalidId(res);
  }

  try {
    const analysis = await Analysis.findById(id);

    if (!analysis) {
      return sendNotFound(res);
    }

    return res.status(200).json({ success: true, data: toAnalysisResponse(analysis) });
  } catch (error) {
    return sendDatabaseError(res, error, "loading the analysis");
  }
};

/**
 * DELETE /api/history/:id
 * Deletes one saved analysis.
 */
export const deleteHistoryById = async (req, res) => {
  const { id } = req.params;

  if (!isValidAnalysisId(id)) {
    return sendInvalidId(res);
  }

  try {
    const deleted = await Analysis.findByIdAndDelete(id);

    if (!deleted) {
      return sendNotFound(res);
    }

    return res.status(200).json({
      success: true,
      message: "Analysis deleted",
      data: { id },
    });
  } catch (error) {
    return sendDatabaseError(res, error, "deleting the analysis");
  }
};
