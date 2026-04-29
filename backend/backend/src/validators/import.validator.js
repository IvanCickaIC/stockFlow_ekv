function parsePositiveInt(value) {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    return null;
  }

  return parsed;
}

function validateBatchIdParams(params) {
  const batchId = parsePositiveInt(params.batchId);
  if (batchId === null) {
    return { valid: false, message: "batchId must be a positive integer" };
  }

  return {
    valid: true,
    value: { batchId }
  };
}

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
  validateWebId,
  validateBatchIdParams
};
