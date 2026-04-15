const INSERT_IMPORT_BATCH = `
  INSERT INTO import_batches (
    web_id,
    total_items,
    main_items
  ) VALUES (?, ?, ?)
`;

const SELECT_IMPORT_BATCH_BY_WEB_ID = `
  SELECT id
  FROM import_batches
  WHERE web_id = ?
  LIMIT 1
`;

const SELECT_IMAGE_REL_PATHS_FOR_IMPORT_BATCH = `
  SELECT DISTINCT pi.rel_path
  FROM product_images pi
  INNER JOIN products p ON p.id = pi.product_id
  WHERE p.import_batch_id = ?
`;

const DELETE_IMPORT_BATCH_BY_ID = `
  DELETE FROM import_batches
  WHERE id = ?
`;

module.exports = {
  INSERT_IMPORT_BATCH,
  SELECT_IMPORT_BATCH_BY_WEB_ID,
  SELECT_IMAGE_REL_PATHS_FOR_IMPORT_BATCH,
  DELETE_IMPORT_BATCH_BY_ID
};
