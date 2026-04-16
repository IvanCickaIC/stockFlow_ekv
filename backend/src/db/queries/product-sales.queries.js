const SELECT_PRODUCT_FOR_SALE = `
  SELECT
    id,
    import_batch_id,
    web_id_order,
    sifra,
    komada
  FROM products
  WHERE id = ?
  LIMIT 1
  FOR UPDATE
`;

const SELECT_SALE_GROUP_PRODUCTS_FOR_UPDATE = `
  SELECT
    id,
    sifra,
    komada
  FROM products
  WHERE web_id_order = ?
    AND import_batch_id = ?
    AND web_id_order IS NOT NULL
  ORDER BY id ASC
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
    quantity,
    sale_group_key
  ) VALUES (?, ?, ?, ?)
`;

const SELECT_PRODUCT_SALES = `
  SELECT
    MIN(ps.id) AS id,
    MIN(ps.product_id) AS product_id,
    GROUP_CONCAT(ps.sifra_snapshot ORDER BY ps.id SEPARATOR ' + ') AS sifra_snapshot,
    MIN(ps.quantity) AS quantity,
    MIN(ps.sold_at) AS sold_at,
    ib.web_id
  FROM product_sales ps
  INNER JOIN products p ON p.id = ps.product_id
  INNER JOIN import_batches ib ON ib.id = p.import_batch_id
  WHERE ps.returned_at IS NULL
  GROUP BY
    ib.web_id,
    COALESCE(ps.sale_group_key, CONCAT('single:', ps.id))
  ORDER BY MIN(ps.sold_at) DESC, MIN(ps.id) DESC
  LIMIT ?
`;

const SELECT_SALE_HEADER_FOR_RETURN = `
  SELECT
    id,
    sale_group_key
  FROM product_sales
  WHERE id = ? AND returned_at IS NULL
  LIMIT 1
  FOR UPDATE
`;

const SELECT_SALE_GROUP_FOR_RETURN = `
  SELECT
    id,
    product_id,
    quantity
  FROM product_sales
  WHERE (
      (? IS NULL AND id = ?)
      OR (? IS NOT NULL AND sale_group_key = ?)
    )
    AND returned_at IS NULL
  ORDER BY id ASC
  FOR UPDATE
`;

const MARK_SALE_GROUP_AS_RETURNED = `
  UPDATE product_sales
  SET returned_at = CURRENT_TIMESTAMP
  WHERE (
      (? IS NULL AND id = ?)
      OR (? IS NOT NULL AND sale_group_key = ?)
    )
    AND returned_at IS NULL
`;

const SELECT_SALE_GROUP_FOR_DELETION = `
  SELECT
    ps.id,
    ps.product_id,
    p.import_batch_id,
    ps.sale_group_key
  FROM product_sales ps
  INNER JOIN products p ON p.id = ps.product_id
  WHERE (
      (? IS NULL AND ps.id = ?)
      OR (? IS NOT NULL AND ps.sale_group_key = ?)
    )
    AND ps.returned_at IS NULL
  ORDER BY ps.id ASC
  FOR UPDATE
`;

module.exports = {
  SELECT_PRODUCT_FOR_SALE,
  SELECT_SALE_GROUP_PRODUCTS_FOR_UPDATE,
  UPDATE_PRODUCT_QUANTITY,
  RESTORE_PRODUCT_QUANTITY,
  INSERT_PRODUCT_SALE,
  SELECT_PRODUCT_SALES,
  SELECT_SALE_HEADER_FOR_RETURN,
  SELECT_SALE_GROUP_FOR_RETURN,
  MARK_SALE_GROUP_AS_RETURNED,
  SELECT_SALE_GROUP_FOR_DELETION
};
