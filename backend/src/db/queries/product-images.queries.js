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

const SELECT_PRODUCT_IMAGE_PATH_BY_PRODUCT_ID_AND_PATH = `
  SELECT path
  FROM product_images
  WHERE product_id = ? AND path = ?
  LIMIT 1
`;

const DELETE_PRODUCT_IMAGE_BY_PRODUCT_ID_AND_PATH = `
  DELETE FROM product_images
  WHERE product_id = ? AND path = ?
  LIMIT 1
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
  SELECT_PRODUCT_IMAGE_PATH_BY_PRODUCT_ID_AND_PATH,
  DELETE_PRODUCT_IMAGE_BY_PRODUCT_ID_AND_PATH,
  buildSelectProductImagePathsByProductIds
};
