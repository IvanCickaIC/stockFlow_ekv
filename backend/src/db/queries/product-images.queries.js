const INSERT_PRODUCT_IMAGE = `
  INSERT INTO product_images (product_id, path)
  VALUES (?, ?)
`;

const SELECT_PRODUCT_IMAGE_PATHS = `
  SELECT path
  FROM product_images
  WHERE product_id = ?
  ORDER BY id ASC
`;

const DELETE_PRODUCT_IMAGES_BY_PRODUCT_ID = `
  DELETE FROM product_images
  WHERE product_id = ?
`;

function buildSelectProductImagePathsByProductIds(placeholders) {
  return `
    SELECT path
    FROM product_images
    WHERE product_id IN (${placeholders})
    ORDER BY id ASC
  `;
}

module.exports = {
  INSERT_PRODUCT_IMAGE,
  SELECT_PRODUCT_IMAGE_PATHS,
  DELETE_PRODUCT_IMAGES_BY_PRODUCT_ID,
  buildSelectProductImagePathsByProductIds
};
