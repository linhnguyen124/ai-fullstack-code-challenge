import fs from "node:fs/promises";
import path from "node:path";
import type { Pool, PoolClient } from "pg";

type Queryable = Pool | PoolClient;

export async function runMigrations(db: Queryable, migrationsDir?: string) {
  const resolvedDir =
    migrationsDir ?? path.resolve(__dirname, "migrations");

  const files = (await fs.readdir(resolvedDir))
    .filter((file) => file.endsWith(".sql"))
    .sort();

  await db.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id SERIAL PRIMARY KEY,
      filename TEXT NOT NULL UNIQUE,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  for (const file of files) {
    const existing = await db.query(
      "SELECT 1 FROM schema_migrations WHERE filename = $1",
      [file]
    );

    if (existing.rowCount) {
      continue;
    }

    const sql = await fs.readFile(path.join(resolvedDir, file), "utf8");

    await db.query("BEGIN");
    try {
      await db.query(sql);
      await db.query(
        "INSERT INTO schema_migrations (filename) VALUES ($1)",
        [file]
      );
      await db.query("COMMIT");
      // eslint-disable-next-line no-console
      console.log(`Applied migration: ${file}`);
    } catch (error) {
      await db.query("ROLLBACK");
      throw error;
    }
  }
}
