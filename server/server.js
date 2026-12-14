// Load variables from server/.env first, before any other file reads process.env
import "dotenv/config";

import app from "./app.js";
import { connectDB } from "./config/db.js";
import { logError } from "./utils/logger.js";

const PORT = process.env.PORT || 5000;

// Local demonstration app: listen on the loopback address only, so the API
// is not reachable from other devices on the network.
const HOST = process.env.HOST || "127.0.0.1";

async function startServer() {
  try {
    // 1. Connect to MongoDB
    await connectDB();

    // 2. Only then start accepting requests
    app.listen(PORT, HOST, () => {
      console.log(`ScamSense server running on http://${HOST}:${PORT}`);
    });
  } catch (error) {
    logError("Could not connect to MongoDB", error);
    console.error("Is the MongoDB service running, and is MONGO_URI in server/.env correct?");
    process.exit(1);
  }
}

startServer();
