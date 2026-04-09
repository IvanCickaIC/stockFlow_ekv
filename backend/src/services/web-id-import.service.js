const axios = require("axios");
const { buildUrl, config } = require("../config");
const { dbPool } = require("../db/pool");
const {
  createImportBatch,
  findImportBatchByWebId
} = require("../repositories/import-batch.repository");
const { createProduct } = require("../repositories/products.repository");
const { mapPayloadToProducts } = require("./web-id-payload.parser");

function createDuplicateWebIdError(webId) {
  const error = new Error("Nije moguce ponovo ubaciti Web-ID " + webId + ", vec postoji u bazi.");
  error.code = "WEB_ID_ALREADY_EXISTS";
  return error;
}

function countMainItems(products) {
  return products.filter((item) => item.isMainItem).length;
}

async function importFromWebId(requestedWebId) {
  const connection = await dbPool.getConnection();

  try {
    const existingBatch = await findImportBatchByWebId(connection, requestedWebId);
    if (existingBatch) {
      throw createDuplicateWebIdError(requestedWebId);
    }

    const response = await axios.get(buildUrl(requestedWebId), {
      timeout: config.webId.timeoutMs,
      responseType: "text"
    });

    const products = mapPayloadToProducts(response.data);

    await connection.beginTransaction();

    const importBatchId = await createImportBatch(connection, {
      webId: requestedWebId,
      totalItems: products.length,
      mainItems: countMainItems(products)
    });

    let currentParentId = null;
    for (const product of products) {
      const createdProductId = await createProduct(connection, {
        ...product,
        importBatchId,
        parentProductId: product.isMainItem ? null : currentParentId,
        webIdOrder: product.isMainItem ? product.webIdOrder : null
      });

      if (product.isMainItem) {
        currentParentId = createdProductId;
      }
    }

    await connection.commit();

    return {
      importBatchId,
      totalItems: products.length,
      mainItems: countMainItems(products)
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

module.exports = {
  importFromWebId
};
