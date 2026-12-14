import mongoose from "mongoose";

import { logError } from "../utils/logger.js";

/**
 * Connects to MongoDB with Mongoose.
 *
 * @param {string} uri - connection string; defaults to MONGO_URI from server/.env
 * @param {object} options - extra Mongoose options (e.g. a shorter timeout in tests)
 */
export async function connectDB(uri = process.env.MONGO_URI, options = {}) {
  if (!uri) {
    throw new Error("MONGO_URI is not set. Add it to server/.env (see server/.env.example).");
  }

  const connection = await mongoose.connect(uri, {
    // Give up after 5 seconds instead of waiting forever if MongoDB is not running
    serverSelectionTimeoutMS: 5000,
    ...options,
  });

  console.log(
    `MongoDB connected: ${connection.connection.host}/${connection.connection.name}`
  );

  // Log problems that happen after the first successful connection
  mongoose.connection.on("error", (error) => {
    logError("MongoDB connection error", error);
  });
  mongoose.connection.on("disconnected", () => {
    console.warn("MongoDB disconnected");
  });

  return connection;
}

/**
 * Closes the MongoDB connection (used by tests and on shutdown).
 */
export async function disconnectDB() {
  await mongoose.disconnect();
}
