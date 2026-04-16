const INSERT_PRODUCT = `
  INSERT INTO products (
    import_batch_id,
    parent_product_id,
    web_id_order,
    sifra,
    tip,
    sirina,
    visina,
    komada
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
`;

const SELECT_PRODUCTS = `
  SELECT
    p.id,
    p.import_batch_id,
    ib.web_id,
    p.web_id_order,
    p.cena,
    p.parent_product_id,
    p.sifra,
    p.tip,
    p.sirina,
    p.visina,
    p.komada,
    (
      SELECT GROUP_CONCAT(sub.path ORDER BY sub.id SEPARATOR '|||__IMGSEP__|||')
      FROM product_images sub
      WHERE sub.product_id = p.id
    ) AS slika_rel_paths_packed,
    CASE
      WHEN p.parent_product_id IS NULL
        AND p.sifra REGEXP '^[0-9]+$'
        AND EXISTS (
          SELECT 1
          FROM products p_prev
          WHERE p_prev.import_batch_id = p.import_batch_id
            AND p_prev.parent_product_id IS NULL
            AND p_prev.id < p.id
          LIMIT 1
        )
      THEN 1
      ELSE 0
    END AS can_merge_with_previous_main
  FROM products p
  INNER JOIN import_batches ib ON ib.id = p.import_batch_id
  WHERE p.komada > 0
  ORDER BY p.id DESC
  LIMIT ?
`;

const SELECT_MAIN_PRODUCT_FOR_MERGE = `
  SELECT id, import_batch_id, parent_product_id, sifra
  FROM products
  WHERE id = ?
  LIMIT 1
  FOR UPDATE
`;

const SELECT_PREVIOUS_MAIN_PRODUCT = `
  SELECT id
  FROM products
  WHERE import_batch_id = ?
    AND parent_product_id IS NULL
    AND id < ?
  ORDER BY id DESC
  LIMIT 1
  FOR UPDATE
`;

const UPDATE_PARENT_PRODUCT = `
  UPDATE products
  SET parent_product_id = ?
  WHERE id = ?
`;

const UPDATE_PRODUCT_PRICE = `
  UPDATE products
  SET cena = ?
  WHERE id = ?
`;

const SELECT_PRODUCT_FOR_IMAGE = `
  SELECT id, parent_product_id
  FROM products
  WHERE id = ?
  LIMIT 1
`;

const DELETE_PRODUCT_BY_ID = `
  DELETE FROM products
  WHERE id = ?
`;

const DELETE_EMPTY_IMPORT_BATCH_BY_ID = `
  DELETE FROM import_batches
  WHERE id = ?
    AND NOT EXISTS (
      SELECT 1
      FROM products p
      WHERE p.import_batch_id = import_batches.id
    )
`;

module.exports = {
  INSERT_PRODUCT,
  SELECT_PRODUCTS,
  SELECT_MAIN_PRODUCT_FOR_MERGE,
  SELECT_PREVIOUS_MAIN_PRODUCT,
  UPDATE_PARENT_PRODUCT,
  UPDATE_PRODUCT_PRICE,
  SELECT_PRODUCT_FOR_IMAGE,
  DELETE_PRODUCT_BY_ID,
  DELETE_EMPTY_IMPORT_BATCH_BY_ID
};
