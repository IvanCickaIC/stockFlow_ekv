const INSERT_PRODUCT_IMAGE = `
  INSERT INTO product_images (product_id, rel_path)
  VALUES (?, ?)
`;

const SELECT_PRODUCT_IMAGE_PATHS = `
  SELECT rel_path
  FROM product_images
  WHERE product_id = ?
  ORDER BY id ASC
`;

module.exports = {
  INSERT_PRODUCT_IMAGE,
  SELECT_PRODUCT_IMAGE_PATHS
};
