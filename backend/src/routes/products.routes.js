const express = require("express");
const {
  listProducts,
  listSoldProducts,
  mergeProductToPreviousMain,
  returnSoldProductToStock,
  sellProductById,
  updateProductPriceById
} = require("../controllers/products.controller");
const { requireAdminAuth } = require("../middleware/admin-auth.middleware");

const productsRouter = express.Router();

productsRouter.get("/", listProducts);
productsRouter.get("/sales", requireAdminAuth, listSoldProducts);
productsRouter.put("/:productId/price", requireAdminAuth, updateProductPriceById);
productsRouter.post("/:productId/sell", requireAdminAuth, sellProductById);
productsRouter.post("/:productId/merge-with-previous-main", requireAdminAuth, mergeProductToPreviousMain);
productsRouter.post("/sales/:saleId/return", requireAdminAuth, returnSoldProductToStock);

module.exports = { productsRouter };
