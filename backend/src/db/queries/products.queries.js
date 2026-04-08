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
    id,
    import_batch_id,
    parent_product_id,
    sifra,
    sirina,
    visina,
    komada
  FROM products
  ORDER BY id DESC
  LIMIT ?
`;

module.exports = {
  INSERT_PRODUCT,
  SELECT_PRODUCTS
};
