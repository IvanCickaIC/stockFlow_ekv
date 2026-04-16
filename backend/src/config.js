const path = require("path");
const dotenv = require("dotenv");

dotenv.config({ path: path.resolve(__dirname, "..", ".env") });

function readString(key, fallback) {
  const value = process.env[key];

  if (value && value.trim() !== "") {
    return value.trim();
  }

  if (fallback !== undefined) {
    return fallback;
  }

  throw new Error(`Missing required environment variable: ${key}`);
}

function readRequiredString(key) {
  const value = process.env[key];

  if (value === undefined) {
    throw new Error(`Missing required environment variable: ${key}`);
  }

  const trimmedValue = value.trim();
  if (trimmedValue === "") {
    throw new Error(`Environment variable ${key} must not be empty`);
  }

  return trimmedValue;
}

function readEnvString(key, fallback) {
  const value = process.env[key];

  if (value !== undefined) {
    return value;
  }

  if (fallback !== undefined) {
    return fallback;
  }

  throw new Error(`Missing required environment variable: ${key}`);
}

function readNumber(key, fallback) {
  const raw = process.env[key];

  if ((raw === undefined || raw.trim() === "") && fallback !== undefined) {
    return fallback;
  }

  const value = Number(raw);
  if (Number.isNaN(value)) {
    throw new Error(`Environment variable ${key} must be a number`);
  }

  return value;
}


const productImagesBasePath = readString("IMAGE_DB_BASE_PATH", "/mnt/Slike/lager");

const config = {
  port: readNumber("PORT", 3000),
  productImages: {
    storageDir: productImagesBasePath,
    dbBasePath: productImagesBasePath,
    publicPath: "/uploads/product-images",
    maxBytes: readNumber("PRODUCT_IMAGE_MAX_BYTES", 5 * 1024 * 1024)
  },
  db: {
    host: readRequiredString("DB_HOST"),
    port: readNumber("DB_PORT"),
    user: readRequiredString("DB_USER"),
    password: readEnvString("DB_PASSWORD"),
    name: readRequiredString("DB_NAME")
  },
  webId: {
    baseUrl: readString("WEB_ID_BASE_URL"),
    timeoutMs: readNumber("WEB_ID_TIMEOUT_MS", 10000)
  },
  admin: {
    password: readString("ADMIN_PASSWORD", "admin123"),
    superPassword: readString("SUPERADMIN_PASSWORD", "admin321")
  }
};

function buildUrl(webId) {
  return `${config.webId.baseUrl.replace(/\/+$/, "")}/${encodeURIComponent(webId)}`;
}

module.exports = { config, buildUrl };
