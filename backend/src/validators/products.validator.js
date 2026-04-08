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

module.exports = {
  validateProductsQuery
};
