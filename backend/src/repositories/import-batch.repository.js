const {
  INSERT_IMPORT_BATCH,
  SELECT_IMPORT_BATCH_BY_WEB_ID
} = require("../db/queries/import-batch.queries");

async function createImportBatch(connection, batch) {
  const [result] = await connection.execute(INSERT_IMPORT_BATCH, [
    batch.webId,
    batch.totalItems,
    batch.mainItems
  ]);

  return result.insertId;
}

async function findImportBatchByWebId(connection, webId) {
  const [rows] = await connection.execute(SELECT_IMPORT_BATCH_BY_WEB_ID, [webId]);
  return rows[0] || null;
}

module.exports = {
  createImportBatch,
  findImportBatchByWebId
};
