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

module.exports = {
  INSERT_IMPORT_BATCH,
  SELECT_IMPORT_BATCH_BY_WEB_ID
};
