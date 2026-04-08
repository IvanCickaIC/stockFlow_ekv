const express = require("express");
const { importByWebId } = require("../controllers/import.controller");

const importRouter = express.Router();

importRouter.post("/import/:webId", importByWebId);

module.exports = { importRouter };
