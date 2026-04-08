const { getProducts } = require("../services/products.service");
const { validateProductsQuery } = require("../validators/products.validator");

async function listProducts(req, res) {
  const validation = validateProductsQuery(req.query);
  if (!validation.valid) {
    res.status(400).json({ message: validation.message });
    return;
  }

  try {
    const rows = await getProducts(validation.value);
    res.status(200).json(rows);
  } catch (error) {
    res.status(500).json({
      message: "Failed to load products",
      details: error.message
    });
  }
}

module.exports = {
  listProducts
};
