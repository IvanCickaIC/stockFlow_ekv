const fs = require("fs/promises");
const path = require("path");
const { config } = require("../config");
const {
  deleteImportBatchById,
  selectImageRelPathsForImportBatch
} = require("../repositories/import-batch.repository");

async function deleteImportBatchWithFiles(batchId) {
  const paths = await selectImageRelPathsForImportBatch(batchId);
  const affectedRows = await deleteImportBatchById(batchId);

  if (affectedRows === 0) {
    const error = new Error("Import batch not found");
    error.code = "IMPORT_BATCH_NOT_FOUND";
    throw error;
  }

  const storageDir = config.productImages.storageDir;
  for (const rel of paths) {
    const absPath = path.join(storageDir, path.basename(String(rel)));
    await fs.unlink(absPath).catch(() => {});
  }

  return { status: "ok", batchId, deletedImageFiles: paths.length };
}

module.exports = {
  deleteImportBatchWithFiles
};
