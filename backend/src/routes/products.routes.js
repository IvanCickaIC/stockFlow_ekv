const express = require("express");
const { listProducts } = require("../controllers/products.controller");

const productsRouter = express.Router();

productsRouter.get("/", listProducts);

module.exports = { productsRouter };
