const {
  listProductSales,
  listProducts,
  mergeMainProductWithPreviousMain,
  returnSoldItemToStock,
  sellProductAndStoreHistory,
  updateProductPrice
} = require("../repositories/products.repository");

async function getProducts(filters) {
  return listProducts(filters);
}

async function sellProduct(payload) {
  const result = await sellProductAndStoreHistory(payload);

  if (result.status === "not_found") {
    const error = new Error("Product not found");
    error.code = "PRODUCT_NOT_FOUND";
    throw error;
  }

  if (result.status === "insufficient_quantity") {
    const error = new Error("Not enough quantity for sale");
    error.code = "INSUFFICIENT_QUANTITY";
    error.currentQuantity = result.currentQuantity;
    throw error;
  }

  return result;
}

async function getProductSales(filters) {
  return listProductSales(filters);
}

async function returnSoldProduct(payload) {
  const result = await returnSoldItemToStock(payload);

  if (result.status === "sale_not_found") {
    const error = new Error("Sold item not found");
    error.code = "SALE_NOT_FOUND";
    throw error;
  }

  return result;
}

async function mergeWithPreviousMain(payload) {
  const result = await mergeMainProductWithPreviousMain(payload);

  if (result.status === "not_found") {
    const error = new Error("Product not found");
    error.code = "PRODUCT_NOT_FOUND";
    throw error;
  }

  if (result.status === "already_child") {
    const error = new Error("Product is already linked to a parent");
    error.code = "PRODUCT_ALREADY_CHILD";
    throw error;
  }

  if (result.status === "not_merge_candidate") {
    const error = new Error("Product is not eligible for merge");
    error.code = "PRODUCT_NOT_ELIGIBLE";
    throw error;
  }

  if (result.status === "previous_main_not_found") {
    const error = new Error("Previous main product not found");
    error.code = "PREVIOUS_MAIN_NOT_FOUND";
    throw error;
  }

  return result;
}

async function setProductPrice(payload) {
  const result = await updateProductPrice(payload);

  if (result.status === "not_found") {
    const error = new Error("Product not found");
    error.code = "PRODUCT_NOT_FOUND";
    throw error;
  }

  return result;
}

module.exports = {
  getProducts,
  sellProduct,
  getProductSales,
  returnSoldProduct,
  mergeWithPreviousMain,
  setProductPrice
};
