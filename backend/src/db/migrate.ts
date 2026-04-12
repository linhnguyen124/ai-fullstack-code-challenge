import { pool } from "./pool";
import { runMigrations } from "./migrations";

void runMigrations(pool)
  .catch((error) => {
    // eslint-disable-next-line no-console
    console.error("Migration failed", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
