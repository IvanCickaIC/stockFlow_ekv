function parsePayload(payload) {
  if (Array.isArray(payload)) {
    return payload;
  }

  if (typeof payload === "string") {
    const parsed = JSON.parse(payload);
    return parsePayload(parsed);
  }

  if (payload && typeof payload === "object") {
    if (Array.isArray(payload.items)) {
      return payload.items;
    }

    if (Array.isArray(payload.data)) {
      return payload.data;
    }
  }

  throw new Error("Web-ID payload does not contain an item array");
}

function toNumberOrNull(value) {
  if (value === undefined || value === null || value === "") {
    return null;
  }

  const numberValue = Number(value);
  return Number.isFinite(numberValue) ? numberValue : null;
}

function toStringOrNull(value) {
  if (value === undefined || value === null) {
    return null;
  }

  const normalized = String(value).trim();
  return normalized === "" ? null : normalized;
}

function mapItemToProduct(item) {
  return {
    isMainItem: Boolean(item.glavnaSifra),
    sifra: toStringOrNull(item.sifra),
    tip: toStringOrNull(item.tip),
    sirina: toNumberOrNull(item.sirina),
    visina: toNumberOrNull(item.visina),
    komada: toNumberOrNull(item.komada)
  };
}

function mapPayloadToProducts(payload) {
  const items = parsePayload(payload);
  return items.map((item) => mapItemToProduct(item));
}

module.exports = {
  parsePayload,
  mapPayloadToProducts
};
