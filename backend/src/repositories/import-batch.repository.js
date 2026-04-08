const { INSERT_IMPORT_BATCH } = require("../db/queries/import-batch.queries");

async function createImportBatch(connection, batch) {
  const [result] = await connection.execute(INSERT_IMPORT_BATCH, [
    batch.webId,
    batch.totalItems,
    batch.mainItems
  ]);

  return result.insertId;
}

module.exports = {
  createImportBatch
};
