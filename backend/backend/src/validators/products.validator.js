function parsePositiveInt(value, fallback) {
  if (value === undefined) {
    return fallback;
  }

  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    return null;
  }

  return parsed;
}

function validateProductsQuery(query) {
  const limit = parsePositiveInt(query.limit, 100);
  if (limit === null || limit > 1000) {
    return { valid: false, message: "limit must be integer between 1 and 1000" };
  }

  return {
    valid: true,
    value: { limit }
  };
}

function validateSellParams(params) {
  const productId = parsePositiveInt(params.productId);
  if (productId === null) {
    return { valid: false, message: "productId must be a positive integer" };
  }

  return {
    valid: true,
    value: { productId }
  };
}

function validateSellBody(body) {
  const quantity = parsePositiveInt(body?.quantity, 1);
  if (quantity === null) {
    return { valid: false, message: "quantity must be a positive integer" };
  }

  return {
    valid: true,
    value: { quantity }
  };
}

function validateProductSalesQuery(query) {
  const limit = parsePositiveInt(query.limit, 100);
  if (limit === null || limit > 1000) {
    return { valid: false, message: "limit must be integer between 1 and 1000" };
  }

  return {
    valid: true,
    value: { limit }
  };
}

function validateReturnSaleParams(params) {
  const saleId = parsePositiveInt(params.saleId);
  if (saleId === null) {
    return { valid: false, message: "saleId must be a positive integer" };
  }

  return {
    valid: true,
    value: { saleId }
  };
}

function validateMergeParams(params) {
  const productId = parsePositiveInt(params.productId);
  if (productId === null) {
    return { valid: false, message: "productId must be a positive integer" };
  }

  return {
    valid: true,
    value: { productId }
  };
}

function validatePriceParams(params) {
  const productId = parsePositiveInt(params.productId);
  if (productId === null) {
    return { valid: false, message: "productId must be a positive integer" };
  }

  return {
    valid: true,
    value: { productId }
  };
}

function validatePriceBody(body) {
  if (!body || !Object.prototype.hasOwnProperty.call(body, "cena")) {
    return { valid: false, message: "cena is required" };
  }

  if (body.cena === null || body.cena === "") {
    return { valid: true, value: { cena: null } };
  }

  const parsed = Number(body.cena);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return { valid: false, message: "cena must be a non-negative number or null" };
  }

  return {
    valid: true,
    value: { cena: Number(parsed.toFixed(2)) }
  };
}

function validateImageParams(params) {
  const productId = parsePositiveInt(params.productId);
  if (productId === null) {
    return { valid: false, message: "productId must be a positive integer" };
  }

  return {
    valid: true,
    value: { productId }
  };
}

function validateDeleteSingleImageQuery(query) {
  const imagePath = String(query?.imagePath || "").trim();
  if (!imagePath) {
    return { valid: false, message: "imagePath query param is required" };
  }

  return {
    valid: true,
    value: { imagePath }
  };
}

module.exports = {
  validateProductsQuery,
  validateSellParams,
  validateSellBody,
  validateProductSalesQuery,
  validateReturnSaleParams,
  validateMergeParams,
  validatePriceParams,
  validatePriceBody,
  validateImageParams,
  validateDeleteSingleImageQuery
};
