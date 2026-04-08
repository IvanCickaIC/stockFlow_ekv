const INSERT_IMPORT_BATCH = `
  INSERT INTO import_batches (
    web_id,
    total_items,
    main_items
  ) VALUES (?, ?, ?)
`;

module.exports = {
  INSERT_IMPORT_BATCH
};
