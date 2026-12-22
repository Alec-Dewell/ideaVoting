import { describe, expect, it } from 'vitest';
import { loadConfig } from './config.ts';

describe('loadConfig', () => {
  it('uses safe defaults when nothing is set', () => {
    expect(loadConfig({})).toEqual({ port: 3001, jiraMode: 'fake' });
  });

  it.each([{ PORT: 'abc' }, { JIRA_MODE: 'live' }])('refuses %o', (env) => {
    expect(() => loadConfig(env)).toThrow('Invalid settings');
  });
});
