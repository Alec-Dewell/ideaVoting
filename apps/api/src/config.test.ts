import { describe, expect, it } from 'vitest';
import { loadConfig } from './config.ts';

describe('loadConfig', () => {
  it('uses port 3001 when none is set', () => {
    expect(loadConfig({})).toEqual({ port: 3001 });
  });

  it('refuses a port that is not a number', () => {
    expect(() => loadConfig({ PORT: 'abc' })).toThrow('Invalid settings');
  });
});
