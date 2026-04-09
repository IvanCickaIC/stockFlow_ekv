const LATEST_DB_VERSION = 5;

const migrations = [
  {
    version: 1,
    description: "Create final import_batches and products schema",
    up: async (connection) => {
      await connection.query(`
        CREATE TABLE IF NOT EXISTS import_batches (
          id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
          total_items INT UNSIGNED NOT NULL DEFAULT 0,
          main_items INT UNSIGNED NOT NULL DEFAULT 0
        )
      `);

      await connection.query(`
        CREATE TABLE IF NOT EXISTS products (
          id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
          import_batch_id BIGINT UNSIGNED NOT NULL,
          parent_product_id BIGINT UNSIGNED NULL,
          sifra VARCHAR(255) NULL,
          sirina DECIMAL(12, 4) NULL,
          visina DECIMAL(12, 4) NULL,
          komada DECIMAL(12, 4) NULL,
          CONSTRAINT fk_products_import_batch
            FOREIGN KEY (import_batch_id) REFERENCES import_batches(id)
            ON DELETE CASCADE,
          CONSTRAINT fk_products_parent_product
            FOREIGN KEY (parent_product_id) REFERENCES products(id)
            ON DELETE SET NULL,
          INDEX idx_products_sifra (sifra),
          INDEX idx_products_parent_product_id (parent_product_id)
        )
      `);
    }
  },
  {
    version: 2,
    description: "Add web_id column to import_batches",
    up: async (connection) => {
      await connection.query(`
        ALTER TABLE import_batches
        ADD COLUMN web_id VARCHAR(255) NULL
      `);
    }
  },
  {
    version: 3,
    description: "Create product_sales table for sold products history",
    up: async (connection) => {
      await connection.query(`
        CREATE TABLE IF NOT EXISTS product_sales (
          id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
          product_id BIGINT UNSIGNED NOT NULL,
          sifra_snapshot VARCHAR(255) NULL,
          quantity DECIMAL(12, 4) NOT NULL,
          sold_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
          CONSTRAINT fk_product_sales_product
            FOREIGN KEY (product_id) REFERENCES products(id)
            ON DELETE RESTRICT,
          INDEX idx_product_sales_product_id (product_id),
          INDEX idx_product_sales_sold_at (sold_at)
        )
      `);
    }
  },
  {
    version: 4,
    description: "Add returned_at column to product_sales",
    up: async (connection) => {
      await connection.query(`
        ALTER TABLE product_sales
        ADD COLUMN returned_at TIMESTAMP NULL DEFAULT NULL,
        ADD INDEX idx_product_sales_returned_at (returned_at)
      `);
    }
  },
  {
    version: 5,
    description: "Add tip column to products",
    up: async (connection) => {
      await connection.query(`
        ALTER TABLE products
        ADD COLUMN tip VARCHAR(255) NULL,
        ADD INDEX idx_products_tip (tip)
      `);
    }
  }
];

async function ensureSchemaVersionTable(connection) {
  await connection.query(`
    CREATE TABLE IF NOT EXISTS schema_version (
      id TINYINT UNSIGNED NOT NULL PRIMARY KEY,
      version INT NOT NULL,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `);

  await connection.query(
    "INSERT IGNORE INTO schema_version (id, version) VALUES (1, 0)"
  );
}

async function getCurrentVersion(connection) {
  const [rows] = await connection.query(
    "SELECT version FROM schema_version WHERE id = 1 LIMIT 1"
  );

  if (rows.length === 0) {
    return 0;
  }

  return Number(rows[0].version) || 0;
}

async function runMigrations(dbPool) {
  const connection = await dbPool.getConnection();

  try {
    await connection.beginTransaction();
    await ensureSchemaVersionTable(connection);

    const currentVersion = await getCurrentVersion(connection);
    const pendingMigrations = migrations
      .filter((migration) => migration.version > currentVersion)
      .sort((a, b) => a.version - b.version);

    for (const migration of pendingMigrations) {
      await migration.up(connection);
      await connection.query("UPDATE schema_version SET version = ? WHERE id = 1", [
        migration.version
      ]);
    }

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

module.exports = { LATEST_DB_VERSION, migrations, runMigrations };
