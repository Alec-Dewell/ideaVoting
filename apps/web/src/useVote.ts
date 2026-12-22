import type { Idea } from '@idea-voting/shared';
import { useState } from 'react';
import { ApiStatusError, setVote } from './api.ts';

/** Saves votes one at a time, and explains when one could not be saved. */
export function useVote(userId: string) {
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState('');

  /** Answers with the idea and its new total, or null if it was not saved. */
  async function vote(ideaId: string, voted: boolean): Promise<Idea | null> {
    if (saving) return null;
    setSaving(true);
    setProblem('');
    try {
      return await setVote(userId, ideaId, voted);
    } catch (error) {
      const closed = error instanceof ApiStatusError && error.status === 409;
      setProblem(
        closed
          ? 'Voting on this idea has closed.'
          : 'Your vote was not saved. Try again.',
      );
      return null;
    } finally {
      setSaving(false);
    }
  }

  return { vote, saving, problem };
}
