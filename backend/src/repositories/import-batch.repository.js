const {
  DELETE_IMPORT_BATCH_BY_ID,
  INSERT_IMPORT_BATCH,
  SELECT_IMAGE_REL_PATHS_FOR_IMPORT_BATCH,
  SELECT_IMPORT_BATCH_BY_WEB_ID
} = require("../db/queries/import-batch.queries");
const { dbPool } = require("../db/pool");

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

async function selectImageRelPathsForImportBatch(batchId) {
  const [rows] = await dbPool.execute(SELECT_IMAGE_REL_PATHS_FOR_IMPORT_BATCH, [batchId]);
  return rows.map((r) => String(r.rel_path));
}

async function deleteImportBatchById(batchId) {
  const [result] = await dbPool.execute(DELETE_IMPORT_BATCH_BY_ID, [batchId]);
  return result.affectedRows;
}

module.exports = {
  createImportBatch,
  findImportBatchByWebId,
  selectImageRelPathsForImportBatch,
  deleteImportBatchById
};
