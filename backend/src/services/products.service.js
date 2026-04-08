const { listProducts } = require("../repositories/products.repository");

async function getProducts(filters) {
  return listProducts(filters);
}

module.exports = {
  getProducts
};
