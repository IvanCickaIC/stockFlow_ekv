function validateWebId(webId) {
  if (typeof webId !== "string") {
    return { valid: false, message: "webId must be a string" };
  }

  const normalized = webId.trim();
  if (normalized.length === 0) {
    return { valid: false, message: "webId is required" };
  }

  return { valid: true, value: normalized };
}

module.exports = {
  validateWebId
};
