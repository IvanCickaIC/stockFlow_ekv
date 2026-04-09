const express = require("express");
const { importByWebId } = require("../controllers/import.controller");
const { requireAdminAuth } = require("../middleware/admin-auth.middleware");

const importRouter = express.Router();

importRouter.post("/import/:webId", requireAdminAuth, importByWebId);

module.exports = { importRouter };
