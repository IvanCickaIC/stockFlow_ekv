const axios = require("axios");
const { buildUrl, config } = require("../config");
const { dbPool } = require("../db/pool");
const { createImportBatch } = require("../repositories/import-batch.repository");
const { createProduct } = require("../repositories/products.repository");
const { mapPayloadToProducts } = require("./web-id-payload.parser");

function countMainItems(products) {
  return products.filter((item) => item.isMainItem).length;
}

async function importFromWebId(requestedWebId) {
  const response = await axios.get(buildUrl(requestedWebId), {
    timeout: config.webId.timeoutMs,
    responseType: "text"
  });

  const products = mapPayloadToProducts(response.data);
  const connection = await dbPool.getConnection();

  try {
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
        parentProductId: product.isMainItem ? null : currentParentId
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
