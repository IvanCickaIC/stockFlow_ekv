const cors = require("cors");
const express = require("express");
const { config } = require("./config");
const { runMigrations } = require("./db/migrations");
const { dbPool } = require("./db/pool");

async function createServer() {
  await runMigrations(dbPool);

  const app = express();
  app.use(cors());
  app.use(express.json());

  app.get("/api/health", (_req, res) => {
    res.status(200).json({ status: "ok" });
  });

  return { app, config };
}

module.exports = { createServer };
