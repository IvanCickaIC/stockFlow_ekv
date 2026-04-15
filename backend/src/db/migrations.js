const LATEST_DB_VERSION = 3;

const migrations = [
  {
    version: 1,
    description:
      "Full schema: import_batches, products (no slika column), product_images, product_sales; CASCADE deletes",
    up: async (connection) => {
      await connection.query(`
        CREATE TABLE IF NOT EXISTS import_batches (
          id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
          web_id VARCHAR(255) NULL,
          total_items INT UNSIGNED NOT NULL DEFAULT 0,
          main_items INT UNSIGNED NOT NULL DEFAULT 0,
          INDEX idx_import_batches_web_id (web_id)
        )
      `);

      await connection.query(`
        CREATE TABLE IF NOT EXISTS products (
          id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
          import_batch_id BIGINT UNSIGNED NOT NULL,
          parent_product_id BIGINT UNSIGNED NULL,
          web_id_order INT UNSIGNED NULL,
          sifra VARCHAR(255) NULL,
          tip VARCHAR(255) NULL,
          cena DECIMAL(12, 2) NULL,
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
          INDEX idx_products_parent_product_id (parent_product_id),
          INDEX idx_products_web_id_order (web_id_order),
          INDEX idx_products_tip (tip),
          INDEX idx_products_cena (cena)
        )
      `);

      await connection.query(`
        CREATE TABLE IF NOT EXISTS product_images (
          id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
          product_id BIGINT UNSIGNED NOT NULL,
          path VARCHAR(255) NOT NULL,
          CONSTRAINT fk_product_images_product
            FOREIGN KEY (product_id) REFERENCES products(id)
            ON DELETE CASCADE,
          INDEX idx_product_images_product_id (product_id)
        )
      `);

      await connection.query(`
        CREATE TABLE IF NOT EXISTS product_sales (
          id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
          product_id BIGINT UNSIGNED NOT NULL,
          sifra_snapshot VARCHAR(255) NULL,
          quantity DECIMAL(12, 4) NOT NULL,
          sold_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
          returned_at TIMESTAMP NULL DEFAULT NULL,
          CONSTRAINT fk_product_sales_product
            FOREIGN KEY (product_id) REFERENCES products(id)
            ON DELETE CASCADE,
          INDEX idx_product_sales_product_id (product_id),
          INDEX idx_product_sales_sold_at (sold_at),
          INDEX idx_product_sales_returned_at (returned_at)
        )
      `);
    }
  },
  {
    version: 2,
    description: "Rename product_images.rel_path to path",
    up: async (connection) => {
      const [columns] = await connection.query("SHOW COLUMNS FROM product_images LIKE 'rel_path'");
      if (columns.length > 0) {
        await connection.query(`
          ALTER TABLE product_images
          CHANGE COLUMN rel_path path VARCHAR(255) NOT NULL
        `);
      }

      await connection.query(`
        UPDATE product_images
        SET path = CONCAT('/mnt/Slike/lager/', path)
        WHERE path NOT LIKE '/%'
      `);
    }
  },
  {
    version: 3,
    description: "Add sale_group_key for grouped sell/return",
    up: async (connection) => {
      const [columns] = await connection.query("SHOW COLUMNS FROM product_sales LIKE 'sale_group_key'");
      if (columns.length === 0) {
        await connection.query(`
          ALTER TABLE product_sales
          ADD COLUMN sale_group_key VARCHAR(64) NULL AFTER quantity
        `);
      }

      const [indexes] = await connection.query("SHOW INDEX FROM product_sales WHERE Key_name = 'idx_product_sales_sale_group_key'");
      if (indexes.length === 0) {
        await connection.query(`
          ALTER TABLE product_sales
          ADD INDEX idx_product_sales_sale_group_key (sale_group_key)
        `);
      }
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
      // eslint-disable-next-line no-console
      console.log(`[migrations] applying version ${migration.version}: ${migration.description}`);
      await migration.up(connection);
      await connection.query("UPDATE schema_version SET version = ? WHERE id = 1", [
        migration.version
      ]);
    }

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    // eslint-disable-next-line no-console
    console.error("[migrations] failed:", error.message || error);
    throw error;
  } finally {
    connection.release();
  }
}

module.exports = { LATEST_DB_VERSION, migrations, runMigrations };
