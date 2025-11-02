// SPDX-License-Identifier: ISC
// Copyright (c) 2025 Ankur Das

import dotenv from "dotenv";
dotenv.config();

import app from "./app.js";
import pool from "./src/database/dbConnection.js";
import { createUsersTable } from "./src/database/createTables.js";

const PORT = process.env.PORT || 3000;

async function startServer() {
  try {
    // Verify database connection
    await pool.connect();
    console.log("✅ Connected to database.");

    // Initialize database schema
    await createUsersTable();

    // Start server after setup
    app.listen(PORT, () => {
      console.log(`🌐 Server is running at http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("❌ Failed to start server:");
    console.error(error.message);
    console.error(
      "Please verify your database configuration in the .env file.",
    );
    process.exit(1);
  }
}

startServer();
