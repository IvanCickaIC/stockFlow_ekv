const crypto = require("crypto");
const fs = require("fs/promises");
const path = require("path");
const { config } = require("../config");
const { detectImageFormat } = require("../utils/detect-image-format");
const {
  deleteSoldSaleProductsAndCleanup,
  deleteProductImagesByProductId,
  deleteSingleProductImageByProductIdAndPath,
  deleteProductById,
  getProductForImageUpdate,
  insertProductImageAndSyncPrimary,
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

const ALLOWED_UPLOAD_MIME = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

function buildImageDbPath(filename) {
  return `${config.productImages.dbBasePath.replace(/\/+$/, "")}/${filename}`;
}

async function setProductImageFromBuffer(payload) {
  const { productId, buffer } = payload;

  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    const error = new Error("Image body is empty");
    error.code = "IMAGE_BODY_INVALID";
    throw error;
  }

  if (buffer.length > config.productImages.maxBytes) {
    const error = new Error("Image exceeds maximum size");
    error.code = "IMAGE_TOO_LARGE";
    throw error;
  }

  const declaredMime = String(payload.contentType || "").split(";")[0].trim().toLowerCase();
  const looseMime = declaredMime === "" || declaredMime === "application/octet-stream";
  if (!looseMime && !ALLOWED_UPLOAD_MIME.has(declaredMime)) {
    const error = new Error("Unsupported Content-Type for image upload");
    error.code = "IMAGE_TYPE_UNSUPPORTED";
    throw error;
  }

  const detected = detectImageFormat(buffer);
  if (!detected) {
    const error = new Error("File is not a recognized image format");
    error.code = "IMAGE_FORMAT_INVALID";
    throw error;
  }

  if (ALLOWED_UPLOAD_MIME.has(declaredMime) && declaredMime !== detected.mime) {
    const error = new Error("Content-Type does not match file contents");
    error.code = "IMAGE_TYPE_MISMATCH";
    throw error;
  }

  const row = await getProductForImageUpdate(productId);
  if (!row) {
    const error = new Error("Product not found");
    error.code = "PRODUCT_NOT_FOUND";
    throw error;
  }

  if (row.parent_product_id !== null) {
    const error = new Error("Images can only be set on main products");
    error.code = "PRODUCT_NOT_MAIN";
    throw error;
  }

  const suffix = crypto.randomBytes(8).toString("hex");
  const newFilename = `product-${productId}-${suffix}.${detected.ext}`;
  const storageDir = config.productImages.storageDir;
  const newAbsPath = path.join(storageDir, newFilename);
  const dbPath = buildImageDbPath(newFilename);

  await fs.writeFile(newAbsPath, buffer);

  const dbResult = await insertProductImageAndSyncPrimary(productId, dbPath);

  return {
    status: "ok",
    productId,
    slika_rel_path: dbResult.slika_rel_path,
    slika_rel_paths: dbResult.slika_rel_paths,
    publicUrl: `${config.productImages.publicPath}/${newFilename}`
  };
}

async function deleteProductWithFiles(payload) {
  const result = await deleteProductById(payload.productId);

  if (result.status === "not_found") {
    const error = new Error("Product not found");
    error.code = "PRODUCT_NOT_FOUND";
    throw error;
  }

  const storageDir = config.productImages.storageDir;
  for (const imagePath of result.paths) {
    const absPath = path.join(storageDir, path.basename(String(imagePath)));
    await fs.unlink(absPath).catch(() => {});
  }

  return { status: "ok", productId: payload.productId };
}

async function deleteProductImagesWithFiles(payload) {
  const row = await getProductForImageUpdate(payload.productId);
  if (!row) {
    const error = new Error("Product not found");
    error.code = "PRODUCT_NOT_FOUND";
    throw error;
  }

  if (row.parent_product_id !== null) {
    const error = new Error("Images can only be deleted on main products");
    error.code = "PRODUCT_NOT_MAIN";
    throw error;
  }

  const result = await deleteProductImagesByProductId(payload.productId);
  const storageDir = config.productImages.storageDir;
  for (const imagePath of result.paths) {
    const absPath = path.join(storageDir, path.basename(String(imagePath)));
    await fs.unlink(absPath).catch(() => {});
  }

  return {
    status: "ok",
    productId: payload.productId,
    deletedImages: result.paths.length
  };
}

async function deleteSingleProductImageWithFile(payload) {
  const row = await getProductForImageUpdate(payload.productId);
  if (!row) {
    const error = new Error("Product not found");
    error.code = "PRODUCT_NOT_FOUND";
    throw error;
  }

  if (row.parent_product_id !== null) {
    const error = new Error("Images can only be deleted on main products");
    error.code = "PRODUCT_NOT_MAIN";
    throw error;
  }

  const result = await deleteSingleProductImageByProductIdAndPath(payload.productId, payload.imagePath);
  if (result.status === "image_not_found") {
    const error = new Error("Image not found on product");
    error.code = "IMAGE_NOT_FOUND";
    throw error;
  }

  const storageDir = config.productImages.storageDir;
  const absPath = path.join(storageDir, path.basename(String(result.path)));
  await fs.unlink(absPath).catch(() => {});

  return {
    status: "ok",
    productId: payload.productId,
    deletedImage: result.path
  };
}

async function deleteSoldSaleProductsWithFiles(payload) {
  const result = await deleteSoldSaleProductsAndCleanup(payload.saleId);

  if (result.status === "sale_not_found") {
    const error = new Error("Sold item not found");
    error.code = "SALE_NOT_FOUND";
    throw error;
  }

  const storageDir = config.productImages.storageDir;
  for (const imagePath of result.paths) {
    const absPath = path.join(storageDir, path.basename(String(imagePath)));
    await fs.unlink(absPath).catch(() => {});
  }

  return {
    status: "ok",
    saleId: payload.saleId,
    deletedProducts: result.deletedProducts,
    deletedBatches: result.deletedBatches
  };
}

module.exports = {
  getProducts,
  sellProduct,
  getProductSales,
  returnSoldProduct,
  mergeWithPreviousMain,
  setProductPrice,
  setProductImageFromBuffer,
  deleteProductWithFiles,
  deleteProductImagesWithFiles,
  deleteSingleProductImageWithFile,
  deleteSoldSaleProductsWithFiles
};
