import { z } from 'zod';

const configSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  JIRA_MODE: z.enum(['fake', 'real']).default('fake'),
});

/** Reads settings once at start-up, so a bad value stops the API straight away. */
export function loadConfig(env: NodeJS.ProcessEnv) {
  const result = configSchema.safeParse(env);
  if (!result.success) {
    throw new Error(`Invalid settings:\n${z.prettifyError(result.error)}`);
  }
  return { port: result.data.PORT, jiraMode: result.data.JIRA_MODE };
}
