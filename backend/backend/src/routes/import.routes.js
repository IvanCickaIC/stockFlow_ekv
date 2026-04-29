const express = require("express");
const { deleteImportBatch, importByWebId } = require("../controllers/import.controller");
const { requireAdminAuth } = require("../middleware/admin-auth.middleware");

const importRouter = express.Router();

importRouter.post("/import/:webId", requireAdminAuth, importByWebId);
importRouter.delete("/batches/:batchId", requireAdminAuth, deleteImportBatch);

module.exports = { importRouter };
