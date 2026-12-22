import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import Sqlite from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import * as schema from './schema.ts';

const migrationsFolder = fileURLToPath(
  new URL('./migrations', import.meta.url),
);

/**
 * Opens the database, creating it if needed, and brings its tables up to date.
 * Pass ':memory:' for a temporary one that disappears when it is closed.
 */
export function openDatabase(file: string) {
  if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true });
  const connection = new Sqlite(file);
  const db = drizzle(connection, { schema });
  migrate(db, { migrationsFolder });
  // SQLite ignores links between tables unless this is on.
  connection.pragma('foreign_keys = ON');
  return Object.assign(db, { close: () => connection.close() });
}

export type Database = ReturnType<typeof openDatabase>;
