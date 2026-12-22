import { rmSync } from 'node:fs';
import { loadConfig } from '../config.ts';
import { openDatabase } from './database.ts';
import { seedIfEmpty } from './seed.ts';

// Deletes the local database, then builds it again with made-up data.
const { databaseFile } = loadConfig(process.env);

try {
  rmSync(databaseFile, { force: true });
} catch (error) {
  throw new Error(
    `Could not delete ${databaseFile}. If the app is running, stop it and try again.`,
    { cause: error },
  );
}

const db = openDatabase(databaseFile);
seedIfEmpty(db);
db.close();
console.log(`Database reset: ${databaseFile}`);
