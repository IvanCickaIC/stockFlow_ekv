const SELECT_PRODUCT_FOR_SALE = `
  SELECT
    id,
    sifra,
    komada
  FROM products
  WHERE id = ?
  LIMIT 1
  FOR UPDATE
`;

const UPDATE_PRODUCT_QUANTITY = `
  UPDATE products
  SET komada = komada - ?
  WHERE id = ?
`;

const RESTORE_PRODUCT_QUANTITY = `
  UPDATE products
  SET komada = komada + ?
  WHERE id = ?
`;

const INSERT_PRODUCT_SALE = `
  INSERT INTO product_sales (
    product_id,
    sifra_snapshot,
    quantity
  ) VALUES (?, ?, ?)
`;

const SELECT_PRODUCT_SALES = `
  SELECT
    ps.id,
    ps.product_id,
    ps.sifra_snapshot,
    ps.quantity,
    ps.sold_at,
    ib.web_id
  FROM product_sales ps
  INNER JOIN products p ON p.id = ps.product_id
  INNER JOIN import_batches ib ON ib.id = p.import_batch_id
  WHERE ps.returned_at IS NULL
  ORDER BY ps.sold_at DESC, ps.id DESC
  LIMIT ?
`;

const SELECT_SALE_FOR_RETURN = `
  SELECT
    id,
    product_id,
    quantity
  FROM product_sales
  WHERE id = ? AND returned_at IS NULL
  LIMIT 1
  FOR UPDATE
`;

const MARK_SALE_AS_RETURNED = `
  UPDATE product_sales
  SET returned_at = CURRENT_TIMESTAMP
  WHERE id = ?
`;

module.exports = {
  SELECT_PRODUCT_FOR_SALE,
  UPDATE_PRODUCT_QUANTITY,
  RESTORE_PRODUCT_QUANTITY,
  INSERT_PRODUCT_SALE,
  SELECT_PRODUCT_SALES,
  SELECT_SALE_FOR_RETURN,
  MARK_SALE_AS_RETURNED
};
