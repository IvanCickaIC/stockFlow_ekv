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

function isNumericSifra(value) {
  if (value === null || value === undefined) {
    return false;
  }

  return /^[0-9]+$/.test(String(value).trim());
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
    const mainProductIdByOrder = new Map();
    for (const product of products) {
      const normalizedWebIdOrder = Number(product.webIdOrder);
      const hasWebIdOrder = Number.isFinite(normalizedWebIdOrder) && normalizedWebIdOrder > 0;
      const normalizedNumericSifra = isNumericSifra(product.sifra) ? Number(product.sifra) : null;
      const hasNumericSifraOrder = Number.isFinite(normalizedNumericSifra) && normalizedNumericSifra > 0;
      const sameOrderMainParentId = hasWebIdOrder
        ? mainProductIdByOrder.get(normalizedWebIdOrder) ||
          (hasNumericSifraOrder ? mainProductIdByOrder.get(normalizedNumericSifra) : null) ||
          null
        : hasNumericSifraOrder
          ? mainProductIdByOrder.get(normalizedNumericSifra) || null
        : null;
      const shouldAutoAttachToPreviousMain =
        product.isMainItem && isNumericSifra(product.sifra) && sameOrderMainParentId !== null;
      const parentProductId = shouldAutoAttachToPreviousMain
        ? sameOrderMainParentId
        : product.isMainItem
          ? null
          : currentParentId;

      const createdProductId = await createProduct(connection, {
        ...product,
        importBatchId,
        parentProductId,
        webIdOrder: product.isMainItem ? product.webIdOrder : null
      });

      if (product.isMainItem && !shouldAutoAttachToPreviousMain) {
        currentParentId = createdProductId;
        if (hasWebIdOrder) {
          mainProductIdByOrder.set(normalizedWebIdOrder, createdProductId);
        }
        if (hasNumericSifraOrder) {
          mainProductIdByOrder.set(normalizedNumericSifra, createdProductId);
        }
      }
    }

    await connection.commit();

    const totalItems = products.length;
    const mainItems = countMainItems(products);

    return {
      importBatchId,
      totalItems,
      mainItems,
      ...(totalItems === 0
        ? {
            warning:
              "Izvor nije vratio nijednu stavku (prazan niz). Proveri Web-ID i odgovor iz WEB_ID_BASE_URL; slike i dalje dodajes rucno u adminu."
          }
        : {})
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
