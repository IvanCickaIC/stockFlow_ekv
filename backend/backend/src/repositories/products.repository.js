const crypto = require("crypto");
const {
  DELETE_EMPTY_IMPORT_BATCH_BY_ID,
  DELETE_PRODUCT_BY_ID,
  INSERT_PRODUCT,
  SELECT_MAIN_PRODUCT_FOR_MERGE,
  SELECT_PREVIOUS_MAIN_PRODUCT,
  SELECT_PRODUCT_FOR_IMAGE,
  SELECT_PRODUCTS,
  UPDATE_PARENT_PRODUCT,
  UPDATE_PRODUCT_PRICE
} = require("../db/queries/products.queries");
const {
  buildSelectProductImagePathsByProductIds,
  DELETE_PRODUCT_IMAGE_BY_PRODUCT_ID_AND_PATH,
  DELETE_PRODUCT_IMAGES_BY_PRODUCT_ID,
  INSERT_PRODUCT_IMAGE,
  SELECT_PRODUCT_IMAGE_PATH_BY_PRODUCT_ID_AND_PATH,
  SELECT_PRODUCT_IMAGE_PATHS
} = require("../db/queries/product-images.queries");
const {
  INSERT_PRODUCT_SALE,
  MARK_SALE_GROUP_AS_RETURNED,
  RESTORE_PRODUCT_QUANTITY,
  SELECT_PRODUCT_FOR_SALE,
  SELECT_SALE_GROUP_FOR_DELETION,
  SELECT_SALE_GROUP_FOR_RETURN,
  SELECT_SALE_GROUP_PRODUCTS_FOR_UPDATE,
  SELECT_SALE_HEADER_FOR_RETURN,
  SELECT_PRODUCT_SALES,
  UPDATE_PRODUCT_QUANTITY
} = require("../db/queries/product-sales.queries");
const { dbPool } = require("../db/pool");

const SLIKA_PATHS_SEP = "|||__IMGSEP__|||";

function parseSlikaRelPathsPacked(packedVal, legacyPath) {
  if (packedVal !== null && packedVal !== undefined) {
    const str = Buffer.isBuffer(packedVal)
      ? packedVal.toString("utf8")
      : typeof packedVal === "string"
        ? packedVal
        : String(packedVal);
    if (str.length) {
      return str.split(SLIKA_PATHS_SEP).map((p) => p.trim()).filter(Boolean);
    }
  }

  const leg = legacyPath ? String(legacyPath).trim() : "";
  return leg ? [leg] : [];
}

function mapProductListRow(row) {
  const paths = parseSlikaRelPathsPacked(row.slika_rel_paths_packed, null);
  const first = paths.length ? paths[0] : null;
  const { slika_rel_paths_packed, ...rest } = row;
  return { ...rest, slika_rel_path: first, slika_rel_paths: paths };
}

async function createProduct(connection, product) {
  const [result] = await connection.execute(INSERT_PRODUCT, [
    product.importBatchId,
    product.parentProductId,
    product.webIdOrder,
    product.sifra,
    product.tip,
    product.sirina,
    product.visina,
    product.komada
  ]);

  return result.insertId;
}

async function listProducts(filters) {
  const [rows] = await dbPool.execute(SELECT_PRODUCTS, [filters.limit]);

  return rows.map(mapProductListRow);
}

async function sellProductAndStoreHistory(payload) {
  const connection = await dbPool.getConnection();

  try {
    await connection.beginTransaction();
    const [productRows] = await connection.execute(SELECT_PRODUCT_FOR_SALE, [payload.productId]);

    if (productRows.length === 0) {
      await connection.rollback();
      return { status: "not_found" };
    }

    const product = productRows[0];
    const productOrder = Number(product.web_id_order);
    const hasGroupOrder = Number.isFinite(productOrder) && productOrder > 0;
    const [groupRows] = hasGroupOrder
      ? await connection.execute(SELECT_SALE_GROUP_PRODUCTS_FOR_UPDATE, [
        productOrder,
        product.import_batch_id
      ])
      : [[product]];
    const saleRows = groupRows.length ? groupRows : [product];

    const insufficientRow = saleRows.find((row) => {
      const rowQuantity = Number(row.komada);
      return !Number.isFinite(rowQuantity) || rowQuantity < payload.quantity;
    });

    if (insufficientRow) {
      const currentQuantity = Number(insufficientRow.komada);
      await connection.rollback();
      return {
        status: "insufficient_quantity",
        currentQuantity: Number.isFinite(currentQuantity) ? currentQuantity : 0
      };
    }

    const saleGroupKey = crypto.randomBytes(12).toString("hex");
    for (const row of saleRows) {
      await connection.execute(UPDATE_PRODUCT_QUANTITY, [payload.quantity, row.id]);
      await connection.execute(INSERT_PRODUCT_SALE, [
        row.id,
        row.sifra,
        payload.quantity,
        saleGroupKey
      ]);
    }
    await connection.commit();

    const soldProduct = saleRows.find((row) => Number(row.id) === Number(payload.productId)) || saleRows[0];
    const soldProductQuantity = Number(soldProduct.komada);
    return {
      status: "ok",
      productId: payload.productId,
      soldQuantity: payload.quantity,
      remainingQuantity: soldProductQuantity - payload.quantity
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function listProductSales(filters) {
  const [rows] = await dbPool.execute(SELECT_PRODUCT_SALES, [filters.limit]);
  return rows;
}

async function returnSoldItemToStock(payload) {
  const connection = await dbPool.getConnection();

  try {
    await connection.beginTransaction();
    const [saleHeaderRows] = await connection.execute(SELECT_SALE_HEADER_FOR_RETURN, [payload.saleId]);

    if (saleHeaderRows.length === 0) {
      await connection.rollback();
      return { status: "sale_not_found" };
    }

    const saleHeader = saleHeaderRows[0];
    const saleGroupKey = saleHeader.sale_group_key ? String(saleHeader.sale_group_key) : null;
    const [saleRows] = await connection.execute(SELECT_SALE_GROUP_FOR_RETURN, [
      saleGroupKey,
      payload.saleId,
      saleGroupKey,
      saleGroupKey
    ]);

    if (saleRows.length === 0) {
      await connection.rollback();
      return { status: "sale_not_found" };
    }

    for (const saleRow of saleRows) {
      await connection.execute(RESTORE_PRODUCT_QUANTITY, [saleRow.quantity, saleRow.product_id]);
    }
    await connection.execute(MARK_SALE_GROUP_AS_RETURNED, [
      saleGroupKey,
      payload.saleId,
      saleGroupKey,
      saleGroupKey
    ]);
    await connection.commit();

    const restoredQuantity = saleRows.reduce((sum, row) => sum + Number(row.quantity || 0), 0);
    return {
      status: "ok",
      saleId: payload.saleId,
      productId: Number(saleRows[0].product_id),
      restoredQuantity
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

function isNumericSifra(value) {
  if (value === null || value === undefined) {
    return false;
  }

  return /^[0-9]+$/.test(String(value).trim());
}

async function mergeMainProductWithPreviousMain(payload) {
  const connection = await dbPool.getConnection();

  try {
    await connection.beginTransaction();
    const [candidateRows] = await connection.execute(SELECT_MAIN_PRODUCT_FOR_MERGE, [payload.productId]);

    if (candidateRows.length === 0) {
      await connection.rollback();
      return { status: "not_found" };
    }

    const candidate = candidateRows[0];
    if (candidate.parent_product_id !== null) {
      await connection.rollback();
      return { status: "already_child" };
    }

    if (!isNumericSifra(candidate.sifra)) {
      await connection.rollback();
      return { status: "not_merge_candidate" };
    }

    const [previousMainRows] = await connection.execute(SELECT_PREVIOUS_MAIN_PRODUCT, [
      candidate.import_batch_id,
      candidate.id
    ]);

    if (previousMainRows.length === 0) {
      await connection.rollback();
      return { status: "previous_main_not_found" };
    }

    const previousMain = previousMainRows[0];
    await connection.execute(UPDATE_PARENT_PRODUCT, [previousMain.id, candidate.id]);
    await connection.commit();

    return {
      status: "ok",
      productId: payload.productId,
      parentProductId: Number(previousMain.id)
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function updateProductPrice(payload) {
  const [result] = await dbPool.execute(UPDATE_PRODUCT_PRICE, [payload.cena, payload.productId]);

  if (result.affectedRows === 0) {
    return { status: "not_found" };
  }

  return { status: "ok", productId: payload.productId, cena: payload.cena };
}

async function getProductForImageUpdate(productId) {
  const [rows] = await dbPool.execute(SELECT_PRODUCT_FOR_IMAGE, [productId]);
  return rows.length ? rows[0] : null;
}

async function insertProductImageAndSyncPrimary(productId, imagePath) {
  const connection = await dbPool.getConnection();

  try {
    await connection.beginTransaction();
    await connection.execute(INSERT_PRODUCT_IMAGE, [productId, imagePath]);
    const [pathRows] = await connection.execute(SELECT_PRODUCT_IMAGE_PATHS, [productId]);
    const paths = pathRows.map((r) => String(r.path));
    await connection.commit();

    const first = paths.length ? paths[0] : null;
    return { status: "ok", productId, slika_rel_path: first, slika_rel_paths: paths };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function deleteProductById(productId) {
  const [pathRows] = await dbPool.execute(SELECT_PRODUCT_IMAGE_PATHS, [productId]);
  const paths = pathRows.map((r) => String(r.path));
  const [result] = await dbPool.execute(DELETE_PRODUCT_BY_ID, [productId]);

  if (result.affectedRows === 0) {
    return { status: "not_found" };
  }

  return { status: "ok", productId, paths };
}

async function deleteProductImagesByProductId(productId) {
  const connection = await dbPool.getConnection();

  try {
    await connection.beginTransaction();
    const [pathRows] = await connection.execute(SELECT_PRODUCT_IMAGE_PATHS, [productId]);
    const paths = pathRows.map((r) => String(r.path));
    await connection.execute(DELETE_PRODUCT_IMAGES_BY_PRODUCT_ID, [productId]);
    await connection.commit();
    return { status: "ok", productId, paths };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function deleteSingleProductImageByProductIdAndPath(productId, imagePath) {
  const connection = await dbPool.getConnection();

  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute(SELECT_PRODUCT_IMAGE_PATH_BY_PRODUCT_ID_AND_PATH, [
      productId,
      imagePath
    ]);
    if (rows.length === 0) {
      await connection.rollback();
      return { status: "image_not_found" };
    }

    await connection.execute(DELETE_PRODUCT_IMAGE_BY_PRODUCT_ID_AND_PATH, [productId, imagePath]);
    await connection.commit();
    return { status: "ok", productId, path: String(rows[0].path) };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function deleteSoldSaleProductsAndCleanup(saleId) {
  const connection = await dbPool.getConnection();

  try {
    await connection.beginTransaction();
    const [saleHeaderRows] = await connection.execute(SELECT_SALE_HEADER_FOR_RETURN, [saleId]);

    if (saleHeaderRows.length === 0) {
      await connection.rollback();
      return { status: "sale_not_found" };
    }

    const saleHeader = saleHeaderRows[0];
    const saleGroupKey = saleHeader.sale_group_key ? String(saleHeader.sale_group_key) : null;
    const [saleRows] = await connection.execute(SELECT_SALE_GROUP_FOR_DELETION, [
      saleGroupKey,
      saleId,
      saleGroupKey,
      saleGroupKey
    ]);

    if (saleRows.length === 0) {
      await connection.rollback();
      return { status: "sale_not_found" };
    }

    const productIds = [...new Set(saleRows.map((row) => Number(row.product_id)).filter(Number.isInteger))];
    const batchIds = [...new Set(saleRows.map((row) => Number(row.import_batch_id)).filter(Number.isInteger))];
    let paths = [];

    if (productIds.length > 0) {
      const placeholders = productIds.map(() => "?").join(", ");
      const selectImagePathsSql = buildSelectProductImagePathsByProductIds(placeholders);
      const [pathRows] = await connection.execute(selectImagePathsSql, productIds);
      paths = pathRows.map((row) => String(row.path));
    }

    for (const productId of productIds) {
      await connection.execute(DELETE_PRODUCT_BY_ID, [productId]);
    }

    let deletedBatches = 0;
    for (const batchId of batchIds) {
      const [deleteBatchResult] = await connection.execute(DELETE_EMPTY_IMPORT_BATCH_BY_ID, [batchId]);
      deletedBatches += Number(deleteBatchResult.affectedRows || 0);
    }

    await connection.commit();
    return {
      status: "ok",
      saleId,
      deletedProducts: productIds.length,
      deletedBatches,
      paths
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

module.exports = {
  createProduct,
  listProducts,
  sellProductAndStoreHistory,
  listProductSales,
  returnSoldItemToStock,
  mergeMainProductWithPreviousMain,
  updateProductPrice,
  getProductForImageUpdate,
  insertProductImageAndSyncPrimary,
  deleteProductById,
  deleteProductImagesByProductId,
  deleteSingleProductImageByProductIdAndPath,
  deleteSoldSaleProductsAndCleanup
};
