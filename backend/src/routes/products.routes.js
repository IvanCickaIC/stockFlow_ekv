const express = require("express");
const { config } = require("../config");
const {
  deleteSoldProductBySaleId,
  deleteProductById,
  deleteProductImagesByProductId,
  deleteSingleProductImageByProductId,
  getAdminRole,
  listProducts,
  listSoldProducts,
  mergeProductToPreviousMain,
  returnSoldProductToStock,
  sellProductById,
  updateProductImageById,
  updateProductPriceById
} = require("../controllers/products.controller");
const { requireAdminAuth, requireSuperAdminAuth } = require("../middleware/admin-auth.middleware");

const productsRouter = express.Router();

const parseProductImageBody = express.raw({
  limit: config.productImages.maxBytes,
  type: () => true
});

productsRouter.get("/", listProducts);
productsRouter.get("/sales", requireAdminAuth, listSoldProducts);
productsRouter.get("/admin-role", requireAdminAuth, getAdminRole);
productsRouter.delete("/:productId", requireAdminAuth, deleteProductById);
productsRouter.put(
  "/:productId/image",
  requireAdminAuth,
  parseProductImageBody,
  updateProductImageById
);
productsRouter.delete("/:productId/images", requireAdminAuth, deleteProductImagesByProductId);
productsRouter.delete("/:productId/image", requireAdminAuth, deleteSingleProductImageByProductId);
productsRouter.put("/:productId/price", requireAdminAuth, updateProductPriceById);
productsRouter.post("/:productId/sell", requireAdminAuth, sellProductById);
productsRouter.post("/:productId/merge-with-previous-main", requireAdminAuth, mergeProductToPreviousMain);
productsRouter.post("/sales/:saleId/return", requireAdminAuth, returnSoldProductToStock);
productsRouter.delete("/sales/:saleId", requireSuperAdminAuth, deleteSoldProductBySaleId);

module.exports = { productsRouter };
