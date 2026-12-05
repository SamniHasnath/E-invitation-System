import { config } from 'dotenv';
import { readdirSync, readFileSync, rmSync } from 'fs';
import { join, resolve } from 'path';
import { Client } from 'pg';

/**
 * Rebuilds the TEST database from the committed Prisma migration files before
 * the suite runs. Applying the SQL directly keeps this independent of which
 * Prisma schema engine is available, and guarantees tests run against exactly
 * the schema that `prisma migrate deploy` would create.
 */
export default async function globalSetup() {
  config({ path: resolve(__dirname, '../.env.test'), override: true, quiet: true });
  if (process.env.TEST_DATABASE_URL) process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
  const url = process.env.DATABASE_URL!;
  if (!/test/i.test(new URL(url).pathname)) {
    throw new Error(`Refusing to reset a database whose name does not contain "test": ${url}`);
  }

  rmSync(resolve(__dirname, '..', process.env.UPLOAD_DIR ?? 'uploads-test'), { recursive: true, force: true });

  const client = new Client({ connectionString: url });
  await client.connect();
  try {
    await client.query('DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;');
    const dir = resolve(__dirname, '../prisma/migrations');
    const migrations = readdirSync(dir, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name)
      .sort();
    for (const name of migrations) {
      await client.query(readFileSync(join(dir, name, 'migration.sql'), 'utf8'));
    }
  } finally {
    await client.end();
  }
}
