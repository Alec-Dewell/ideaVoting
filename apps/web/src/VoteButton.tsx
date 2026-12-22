import type { Idea } from '@idea-voting/shared';
import { useState } from 'react';
import { ApiStatusError, setVote } from './api.ts';

interface Props {
  idea: Idea;
  userId: string;
  /** Receives the idea as the API now has it, with the new total. */
  onVoted: (idea: Idea) => void;
}

export function VoteButton({ idea, userId, onVoted }: Props) {
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState('');

  if (idea.status !== 'open-for-votes') {
    return idea.hasVoted ? <p>You voted for this idea.</p> : null;
  }

  async function changeVote() {
    if (saving) return;
    setSaving(true);
    setProblem('');
    try {
      onVoted(await setVote(userId, idea.id, !idea.hasVoted));
    } catch (error) {
      const closed = error instanceof ApiStatusError && error.status === 409;
      setProblem(
        closed
          ? 'Voting on this idea has closed.'
          : 'Your vote was not saved. Try again.',
      );
    } finally {
      setSaving(false);
    }
  }

  const action = idea.hasVoted ? 'Remove vote' : 'Vote';
  return (
    <div className="vote">
      <button
        type="button"
        className={idea.hasVoted ? 'quiet' : undefined}
        aria-label={`${action}: ${idea.title}`}
        // Stays focusable while saving, so keyboard users keep their place.
        aria-disabled={saving}
        onClick={() => void changeVote()}
      >
        {action}
      </button>
      {problem && <p role="alert">{problem}</p>}
    </div>
  );
}
