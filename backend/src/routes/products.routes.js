const express = require("express");
const { config } = require("../config");
const {
  deleteProductById,
  deleteProductImagesByProductId,
  listProducts,
  listSoldProducts,
  mergeProductToPreviousMain,
  returnSoldProductToStock,
  sellProductById,
  updateProductImageById,
  updateProductPriceById
} = require("../controllers/products.controller");
const { requireAdminAuth } = require("../middleware/admin-auth.middleware");

const productsRouter = express.Router();

const parseProductImageBody = express.raw({
  limit: config.productImages.maxBytes,
  type: () => true
});

productsRouter.get("/", listProducts);
productsRouter.get("/sales", requireAdminAuth, listSoldProducts);
productsRouter.delete("/:productId", requireAdminAuth, deleteProductById);
productsRouter.put(
  "/:productId/image",
  requireAdminAuth,
  parseProductImageBody,
  updateProductImageById
);
productsRouter.delete("/:productId/images", requireAdminAuth, deleteProductImagesByProductId);
productsRouter.put("/:productId/price", requireAdminAuth, updateProductPriceById);
productsRouter.post("/:productId/sell", requireAdminAuth, sellProductById);
productsRouter.post("/:productId/merge-with-previous-main", requireAdminAuth, mergeProductToPreviousMain);
productsRouter.post("/sales/:saleId/return", requireAdminAuth, returnSoldProductToStock);

module.exports = { productsRouter };
