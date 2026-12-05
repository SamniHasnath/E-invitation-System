/**
 * Prisma CLI configuration (migrations, seed).
 * Loads .env explicitly because Prisma skips automatic .env loading when a
 * config file is present.
 *
 * Schema engine selection:
 *  - default  → Prisma's standard schema-engine binary (downloaded on first use).
 *  - PRISMA_SCHEMA_ENGINE=js → Prisma's WASM schema engine through the pg driver
 *    adapter. Use only where binaries.prisma.sh is unreachable (offline/CI
 *    sandboxes). Both produce the same migration SQL.
 */
import { config } from 'dotenv';
config({ quiet: true });
import path from 'node:path';
import { defineConfig } from 'prisma/config';
import { PrismaPg } from '@prisma/adapter-pg';

const useJsEngine = process.env.PRISMA_SCHEMA_ENGINE === 'js';

export default defineConfig({
  schema: path.join('prisma', 'schema.prisma'),
  migrations: {
    path: path.join('prisma', 'migrations'),
    seed: 'ts-node prisma/seed.ts',
  },
  ...(useJsEngine
    ? {
        experimental: { adapter: true },
        engine: 'js' as const,
        adapter: async () => new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
      }
    : {}),
});
