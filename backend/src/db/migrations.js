const LATEST_DB_VERSION = 6;

const migrations = [
  {
    version: 1,
    description: "Create import_batches and products tables",
    up: async (connection) => {
      await connection.query(`
        CREATE TABLE IF NOT EXISTS import_batches (
          id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
          requested_web_id VARCHAR(128) NOT NULL,
          source_url VARCHAR(512) NOT NULL,
          total_items INT UNSIGNED NOT NULL DEFAULT 0,
          main_items INT UNSIGNED NOT NULL DEFAULT 0,
          created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
          INDEX idx_import_batches_requested_web_id (requested_web_id),
          INDEX idx_import_batches_created_at (created_at)
        )
      `);

      await connection.query(`
        CREATE TABLE IF NOT EXISTS products (
          id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
          import_batch_id BIGINT UNSIGNED NOT NULL,
          parent_product_id BIGINT UNSIGNED NULL,
          requested_web_id VARCHAR(128) NOT NULL,
          source_web_id VARCHAR(128) NULL,
          is_main_item TINYINT(1) NOT NULL DEFAULT 0,
          proizvod VARCHAR(255) NULL,
          sifra VARCHAR(255) NULL,
          sirina DECIMAL(12, 4) NULL,
          visina DECIMAL(12, 4) NULL,
          kolicina DECIMAL(12, 4) NULL,
          is_sold TINYINT(1) NOT NULL DEFAULT 0,
          created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
          CONSTRAINT fk_products_import_batch
            FOREIGN KEY (import_batch_id) REFERENCES import_batches(id)
            ON DELETE CASCADE,
          CONSTRAINT fk_products_parent_product
            FOREIGN KEY (parent_product_id) REFERENCES products(id)
            ON DELETE SET NULL,
          UNIQUE KEY uq_products_requested_source_web_id (requested_web_id, source_web_id),
          INDEX idx_products_requested_web_id (requested_web_id),
          INDEX idx_products_is_main_item (is_main_item),
          INDEX idx_products_sifra (sifra),
          INDEX idx_products_parent_product_id (parent_product_id),
          INDEX idx_products_is_sold (is_sold)
        )
      `);
    }
  },
  {
    version: 2,
    description: "Extend products schema for parser fields and auditing",
    up: async (connection) => {
      await connection.query(`
        ALTER TABLE products
          ADD COLUMN tip VARCHAR(255) NULL AFTER is_main_item,
          ADD COLUMN profil VARCHAR(255) NULL AFTER tip,
          ADD COLUMN boja VARCHAR(255) NULL AFTER profil,
          ADD COLUMN glavna_sifra TINYINT(1) NOT NULL DEFAULT 0 AFTER boja,
          ADD COLUMN cena DECIMAL(12, 4) NULL AFTER kolicina,
          ADD COLUMN cena_jm DECIMAL(12, 4) NULL AFTER cena,
          ADD COLUMN raw_json LONGTEXT NULL AFTER cena_jm,
          ADD COLUMN sold_at TIMESTAMP NULL AFTER is_sold,
          ADD INDEX idx_products_tip (tip)
      `);
    }
  },
  {
    version: 3,
    description: "Add missing komada column to products",
    up: async (connection) => {
      await connection.query(`
        ALTER TABLE products
          ADD COLUMN komada DECIMAL(12, 4) NULL AFTER visina
      `);
    }
  },
  {
    version: 4,
    description: "Drop unnecessary columns for minimal product model",
    up: async (connection) => {
      await connection.query(`
        ALTER TABLE products
          DROP INDEX uq_products_requested_source_web_id,
          DROP INDEX idx_products_requested_web_id,
          DROP INDEX idx_products_is_main_item,
          DROP INDEX idx_products_is_sold,
          DROP INDEX idx_products_tip
      `);

      await connection.query(`
        ALTER TABLE products
          DROP COLUMN requested_web_id,
          DROP COLUMN source_web_id,
          DROP COLUMN is_main_item,
          DROP COLUMN tip,
          DROP COLUMN profil,
          DROP COLUMN boja,
          DROP COLUMN glavna_sifra,
          DROP COLUMN proizvod,
          DROP COLUMN cena,
          DROP COLUMN cena_jm,
          DROP COLUMN raw_json,
          DROP COLUMN is_sold,
          DROP COLUMN sold_at,
          DROP COLUMN created_at
      `);

      await connection.query(`
        ALTER TABLE import_batches
          DROP INDEX idx_import_batches_requested_web_id,
          DROP INDEX idx_import_batches_created_at
      `);

      await connection.query(`
        ALTER TABLE import_batches
          DROP COLUMN requested_web_id,
          DROP COLUMN created_at
      `);
    }
  },
  {
    version: 5,
    description: "Drop kolicina from products",
    up: async (connection) => {
      await connection.query(`
        ALTER TABLE products
          DROP COLUMN kolicina
      `);
    }
  },
  {
    version: 6,
    description: "Drop source_url from import_batches",
    up: async (connection) => {
      await connection.query(`
        ALTER TABLE import_batches
          DROP COLUMN source_url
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
