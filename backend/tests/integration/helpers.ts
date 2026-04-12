import { pool } from "../../src/db/pool";
import { runMigrations } from "../../src/db/migrations";

export async function prepareIntegrationDatabase() {
  await runMigrations(pool);
}

export async function resetIntegrationDatabase() {
  await pool.query("TRUNCATE TABLE campaign_recipients, campaigns, recipients, users RESTART IDENTITY CASCADE");
}

export async function closeIntegrationDatabase() {
  await pool.end();
}
