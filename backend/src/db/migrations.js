const LATEST_DB_VERSION = 0;

const migrations = [];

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
