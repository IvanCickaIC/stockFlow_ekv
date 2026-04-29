const fs = require("fs");
const cors = require("cors");
const express = require("express");
const { config } = require("./config");
const { runMigrations } = require("./db/migrations");
const { dbPool } = require("./db/pool");
const { importRouter } = require("./routes/import.routes");
const { productsRouter } = require("./routes/products.routes");

async function createServer() {
  await runMigrations(dbPool);

  const app = express();
  app.use(cors());
  app.use(express.json());

  fs.mkdirSync(config.productImages.storageDir, { recursive: true });
  app.use(config.productImages.publicPath, express.static(config.productImages.storageDir));

  app.get("/api/health", (_req, res) => {
    res.status(200).json({ status: "ok" });
  });

  app.use("/api/web-id", importRouter);
  app.use("/api/products", productsRouter);

  return { app, config };
}

module.exports = { createServer };
