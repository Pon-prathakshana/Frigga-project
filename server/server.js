// Load variables from server/.env first, before any other file reads process.env
import "dotenv/config";

import app from "./app.js";
import { connectDB } from "./config/db.js";

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    // 1. Connect to MongoDB
    await connectDB();

    // 2. Only then start accepting requests
    app.listen(PORT, () => {
      console.log(`ScamSense server running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Could not connect to MongoDB:", error.message);
    console.error("Is the MongoDB service running, and is MONGO_URI in server/.env correct?");
    process.exit(1);
  }
}

startServer();
