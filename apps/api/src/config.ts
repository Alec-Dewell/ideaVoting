import { fileURLToPath } from 'node:url';
import { z } from 'zod';

const defaultDatabaseFile = fileURLToPath(
  new URL('../data/idea-voting.db', import.meta.url),
);

const configSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  JIRA_MODE: z.enum(['fake', 'real']).default('fake'),
  DATABASE_FILE: z.string().min(1).default(defaultDatabaseFile),
});

/** Reads settings once at start-up, so a bad value stops the API straight away. */
export function loadConfig(env: NodeJS.ProcessEnv) {
  const result = configSchema.safeParse(env);
  if (!result.success) {
    throw new Error(`Invalid settings:\n${z.prettifyError(result.error)}`);
  }
  return {
    port: result.data.PORT,
    jiraMode: result.data.JIRA_MODE,
    databaseFile: result.data.DATABASE_FILE,
  };
}
