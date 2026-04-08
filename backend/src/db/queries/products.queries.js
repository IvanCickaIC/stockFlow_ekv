const INSERT_PRODUCT = `
  INSERT INTO products (
    import_batch_id,
    parent_product_id,
    sifra,
    sirina,
    visina,
    komada
  ) VALUES (?, ?, ?, ?, ?, ?)
`;

const SELECT_PRODUCTS = `
  SELECT
    p.id,
    p.import_batch_id,
    ib.web_id,
    p.parent_product_id,
    p.sifra,
    p.sirina,
    p.visina,
    p.komada
  FROM products p
  INNER JOIN import_batches ib ON ib.id = p.import_batch_id
  ORDER BY p.id DESC
  LIMIT ?
`;

module.exports = {
  INSERT_PRODUCT,
  SELECT_PRODUCTS
};
