import { config } from 'dotenv';
import { resolve } from 'path';

// Tests always run against the disposable database in .env.test — never .env.
config({ path: resolve(__dirname, '../.env.test'), override: true, quiet: true });
// Optional: point the suite at another disposable database (e.g. a Docker container).
if (process.env.TEST_DATABASE_URL) process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
