const LATEST_DB_VERSION = 1;

const migrations = [
  {
    version: 1,
    description: "Create final schema (import_batches, products, product_sales)",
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
          slika_rel_path VARCHAR(255) NULL,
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
          INDEX idx_products_cena (cena),
          INDEX idx_products_slika_rel_path (slika_rel_path)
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
            ON DELETE RESTRICT,
          INDEX idx_product_sales_product_id (product_id),
          INDEX idx_product_sales_sold_at (sold_at),
          INDEX idx_product_sales_returned_at (returned_at)
        )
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
