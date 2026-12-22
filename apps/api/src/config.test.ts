import { describe, expect, it } from 'vitest';
import { loadConfig } from './config.ts';

describe('loadConfig', () => {
  it('uses safe defaults when nothing is set', () => {
    const { databaseFile, ...rest } = loadConfig({});
    expect(rest).toEqual({
      userSwitcher: false,
      port: 3001,
      jiraMode: 'fake',
      refreshMinutes: 5,
    });
    expect(databaseFile).toContain('idea-voting.db');
  });

  it.each([{ PORT: 'abc' }, { JIRA_MODE: 'live' }, { REFRESH_MINUTES: '0' }])(
    'refuses %o',
    (env) => {
      expect(() => loadConfig(env)).toThrow('Invalid settings');
    },
  );

  it.each(['development', 'test'])('allows the switcher in %s', (mode) => {
    const env = { NODE_ENV: mode, USER_SWITCHER: 'on' };
    expect(loadConfig(env).userSwitcher).toBe(true);
  });

  it.each([{ NODE_ENV: 'production' }, {}])(
    'refuses the switcher when the mode is %o',
    (env) => {
      expect(() => loadConfig({ ...env, USER_SWITCHER: 'on' })).toThrow(
        'The switcher lets anyone be anyone',
      );
    },
  );
});
