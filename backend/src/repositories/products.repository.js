const {
  INSERT_PRODUCT,
  SELECT_PRODUCTS
} = require("../db/queries/products.queries");
const { dbPool } = require("../db/pool");

async function createProduct(connection, product) {
  const [result] = await connection.execute(INSERT_PRODUCT, [
    product.importBatchId,
    product.parentProductId,
    product.sifra,
    product.sirina,
    product.visina,
    product.komada
  ]);

  return result.insertId;
}

async function listProducts(filters) {
  const [rows] = await dbPool.execute(SELECT_PRODUCTS, [filters.limit]);

  return rows;
}

module.exports = {
  createProduct,
  listProducts
};
