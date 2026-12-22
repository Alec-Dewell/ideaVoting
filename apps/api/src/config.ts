import { fileURLToPath } from 'node:url';
import { z } from 'zod';

const defaultDatabaseFile = fileURLToPath(
  new URL('../data/idea-voting.db', import.meta.url),
);

const configSchema = z
  .object({
    // If nobody says where the app is running, assume the strictest place.
    NODE_ENV: z
      .enum(['development', 'test', 'production'])
      .default('production'),
    USER_SWITCHER: z.enum(['on', 'off']).default('off'),
    PORT: z.coerce.number().int().min(1).max(65535).default(3001),
    JIRA_MODE: z.enum(['fake', 'real']).default('fake'),
    REFRESH_MINUTES: z.coerce.number().min(1).max(1440).default(5),
    DATABASE_FILE: z.string().min(1).default(defaultDatabaseFile),
  })
  .refine(
    (env) => env.USER_SWITCHER === 'off' || env.NODE_ENV !== 'production',
    {
      path: ['USER_SWITCHER'],
      message:
        'The switcher lets anyone be anyone, so it only works when NODE_ENV is development or test.',
    },
  );

/** Reads settings once at start-up, so a bad value stops the API straight away. */
export function loadConfig(env: NodeJS.ProcessEnv) {
  const result = configSchema.safeParse(env);
  if (!result.success) {
    throw new Error(`Invalid settings:\n${z.prettifyError(result.error)}`);
  }
  return {
    userSwitcher: result.data.USER_SWITCHER === 'on',
    port: result.data.PORT,
    jiraMode: result.data.JIRA_MODE,
    refreshMinutes: result.data.REFRESH_MINUTES,
    databaseFile: result.data.DATABASE_FILE,
  };
}
