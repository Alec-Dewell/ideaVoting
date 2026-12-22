import { expect, it } from 'vitest';

// Fails on purpose, to show that a failing test blocks a merge. Never merge this.
it('fails on purpose', () => {
  expect(1 + 1).toBe(3);
});
