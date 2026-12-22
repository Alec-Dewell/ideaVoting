import type { JiraClient } from './client.ts';
import { createFakeJira } from './fake.ts';

export type JiraMode = 'fake' | 'real';

/** Picks the Jira the app talks to. IV-2 adds the real one here. */
export function createJiraClient(mode: JiraMode): JiraClient {
  if (mode === 'real') {
    throw new Error(
      'JIRA_MODE is "real", but the real Jira connection has not been built yet. Use JIRA_MODE=fake.',
    );
  }
  return createFakeJira();
}
