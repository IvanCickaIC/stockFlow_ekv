const {
  deleteSoldSaleProductsWithFiles,
  deleteProductImagesWithFiles,
  deleteSingleProductImageWithFile,
  deleteProductWithFiles,
  getProductSales,
  getProducts,
  mergeWithPreviousMain,
  returnSoldProduct,
  sellProduct,
  setProductImageFromBuffer,
  setProductPrice
} = require("../services/products.service");
const {
  validateImageParams,
  validateDeleteSingleImageQuery,
  validateMergeParams,
  validatePriceBody,
  validatePriceParams,
  validateProductSalesQuery,
  validateProductsQuery,
  validateReturnSaleParams,
  validateSellBody,
  validateSellParams
} = require("../validators/products.validator");

async function listProducts(req, res) {
  const validation = validateProductsQuery(req.query);
  if (!validation.valid) {
    res.status(400).json({ message: validation.message });
    return;
  }

  try {
    const rows = await getProducts(validation.value);
    res.status(200).json(rows);
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error("[products] GET / failed:", error.message || error);
    res.status(500).json({
      message: "Failed to load products",
      details: error.message
    });
  }
}

async function sellProductById(req, res) {
  const paramsValidation = validateSellParams(req.params);
  if (!paramsValidation.valid) {
    res.status(400).json({ message: paramsValidation.message });
    return;
  }

  const bodyValidation = validateSellBody(req.body);
  if (!bodyValidation.valid) {
    res.status(400).json({ message: bodyValidation.message });
    return;
  }

  try {
    const result = await sellProduct({
      productId: paramsValidation.value.productId,
      quantity: bodyValidation.value.quantity
    });
    res.status(200).json(result);
  } catch (error) {
    if (error.code === "PRODUCT_NOT_FOUND") {
      res.status(404).json({ message: error.message });
      return;
    }

    if (error.code === "INSUFFICIENT_QUANTITY") {
      res.status(400).json({
        message: error.message,
        currentQuantity: error.currentQuantity
      });
      return;
    }

    res.status(500).json({
      message: "Failed to sell product",
      details: error.message
    });
  }
}

async function listSoldProducts(req, res) {
  const validation = validateProductSalesQuery(req.query);
  if (!validation.valid) {
    res.status(400).json({ message: validation.message });
    return;
  }

  try {
    const rows = await getProductSales(validation.value);
    res.status(200).json(rows);
  } catch (error) {
    res.status(500).json({
      message: "Failed to load sold products",
      details: error.message
    });
  }
}

async function returnSoldProductToStock(req, res) {
  const paramsValidation = validateReturnSaleParams(req.params);
  if (!paramsValidation.valid) {
    res.status(400).json({ message: paramsValidation.message });
    return;
  }

  try {
    const result = await returnSoldProduct(paramsValidation.value);
    res.status(200).json(result);
  } catch (error) {
    if (error.code === "SALE_NOT_FOUND") {
      res.status(404).json({ message: error.message });
      return;
    }

    res.status(500).json({
      message: "Failed to return sold product to stock",
      details: error.message
    });
  }
}

async function deleteSoldProductBySaleId(req, res) {
  const paramsValidation = validateReturnSaleParams(req.params);
  if (!paramsValidation.valid) {
    res.status(400).json({ message: paramsValidation.message });
    return;
  }

  try {
    const result = await deleteSoldSaleProductsWithFiles(paramsValidation.value);
    res.status(200).json(result);
  } catch (error) {
    if (error.code === "SALE_NOT_FOUND") {
      res.status(404).json({ message: error.message });
      return;
    }

    res.status(500).json({
      message: "Failed to delete sold product",
      details: error.message
    });
  }
}

async function getAdminRole(req, res) {
  res.status(200).json({ role: req.adminRole || null });
}

async function mergeProductToPreviousMain(req, res) {
  const paramsValidation = validateMergeParams(req.params);
  if (!paramsValidation.valid) {
    res.status(400).json({ message: paramsValidation.message });
    return;
  }

  try {
    const result = await mergeWithPreviousMain(paramsValidation.value);
    res.status(200).json(result);
  } catch (error) {
    if (error.code === "PRODUCT_NOT_FOUND") {
      res.status(404).json({ message: error.message });
      return;
    }

    if (
      error.code === "PRODUCT_ALREADY_CHILD" ||
      error.code === "PRODUCT_NOT_ELIGIBLE" ||
      error.code === "PREVIOUS_MAIN_NOT_FOUND"
    ) {
      res.status(400).json({ message: error.message });
      return;
    }

    res.status(500).json({
      message: "Failed to merge product",
      details: error.message
    });
  }
}

async function deleteProductById(req, res) {
  const paramsValidation = validateImageParams(req.params);
  if (!paramsValidation.valid) {
    res.status(400).json({ message: paramsValidation.message });
    return;
  }

  try {
    const result = await deleteProductWithFiles({
      productId: paramsValidation.value.productId
    });
    res.status(200).json(result);
  } catch (error) {
    if (error.code === "PRODUCT_NOT_FOUND") {
      res.status(404).json({ message: error.message });
      return;
    }

    res.status(500).json({
      message: "Failed to delete product",
      details: error.message
    });
  }
}

async function updateProductImageById(req, res) {
  const paramsValidation = validateImageParams(req.params);
  if (!paramsValidation.valid) {
    res.status(400).json({ message: paramsValidation.message });
    return;
  }

  const buffer = req.body;
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    res.status(400).json({
      message:
        "Send raw image bytes in the request body with Content-Type image/jpeg, image/png, image/webp, or image/gif"
    });
    return;
  }

  try {
    const result = await setProductImageFromBuffer({
      productId: paramsValidation.value.productId,
      buffer,
      contentType: req.headers["content-type"]
    });
    res.status(200).json(result);
  } catch (error) {
    if (error.code === "PRODUCT_NOT_FOUND") {
      res.status(404).json({ message: error.message });
      return;
    }

    if (
      error.code === "PRODUCT_NOT_MAIN" ||
      error.code === "IMAGE_BODY_INVALID" ||
      error.code === "IMAGE_TOO_LARGE" ||
      error.code === "IMAGE_TYPE_UNSUPPORTED" ||
      error.code === "IMAGE_FORMAT_INVALID" ||
      error.code === "IMAGE_TYPE_MISMATCH"
    ) {
      res.status(400).json({ message: error.message });
      return;
    }

    res.status(500).json({
      message: "Failed to save product image",
      details: error.message
    });
  }
}

async function deleteProductImagesByProductId(req, res) {
  const paramsValidation = validateImageParams(req.params);
  if (!paramsValidation.valid) {
    res.status(400).json({ message: paramsValidation.message });
    return;
  }

  try {
    const result = await deleteProductImagesWithFiles({
      productId: paramsValidation.value.productId
    });
    res.status(200).json(result);
  } catch (error) {
    if (error.code === "PRODUCT_NOT_FOUND") {
      res.status(404).json({ message: error.message });
      return;
    }

    if (error.code === "PRODUCT_NOT_MAIN") {
      res.status(400).json({ message: error.message });
      return;
    }

    res.status(500).json({
      message: "Failed to delete product images",
      details: error.message
    });
  }
}

async function deleteSingleProductImageByProductId(req, res) {
  const paramsValidation = validateImageParams(req.params);
  if (!paramsValidation.valid) {
    res.status(400).json({ message: paramsValidation.message });
    return;
  }

  const queryValidation = validateDeleteSingleImageQuery(req.query);
  if (!queryValidation.valid) {
    res.status(400).json({ message: queryValidation.message });
    return;
  }

  try {
    const result = await deleteSingleProductImageWithFile({
      productId: paramsValidation.value.productId,
      imagePath: queryValidation.value.imagePath
    });
    res.status(200).json(result);
  } catch (error) {
    if (error.code === "PRODUCT_NOT_FOUND") {
      res.status(404).json({ message: error.message });
      return;
    }

    if (error.code === "PRODUCT_NOT_MAIN" || error.code === "IMAGE_NOT_FOUND") {
      res.status(400).json({ message: error.message });
      return;
    }

    res.status(500).json({
      message: "Failed to delete single product image",
      details: error.message
    });
  }
}

async function updateProductPriceById(req, res) {
  const paramsValidation = validatePriceParams(req.params);
  if (!paramsValidation.valid) {
    res.status(400).json({ message: paramsValidation.message });
    return;
  }

  const bodyValidation = validatePriceBody(req.body);
  if (!bodyValidation.valid) {
    res.status(400).json({ message: bodyValidation.message });
    return;
  }

  try {
    const result = await setProductPrice({
      productId: paramsValidation.value.productId,
      cena: bodyValidation.value.cena
    });
    res.status(200).json(result);
  } catch (error) {
    if (error.code === "PRODUCT_NOT_FOUND") {
      res.status(404).json({ message: error.message });
      return;
    }

    res.status(500).json({
      message: "Failed to update product price",
      details: error.message
    });
  }
}

module.exports = {
  listProducts,
  sellProductById,
  listSoldProducts,
  returnSoldProductToStock,
  getAdminRole,
  deleteSoldProductBySaleId,
  mergeProductToPreviousMain,
  updateProductPriceById,
  updateProductImageById,
  deleteProductImagesByProductId,
  deleteSingleProductImageByProductId,
  deleteProductById
};
