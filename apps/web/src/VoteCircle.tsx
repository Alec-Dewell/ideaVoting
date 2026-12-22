import type { Idea } from '@idea-voting/shared';
import { useState } from 'react';
import { ApiStatusError, setVote } from './api.ts';

interface Props {
  idea: Idea;
  userId: string;
  /** Receives the idea as the API now has it, with the new total. */
  onVoted: (idea: Idea) => void;
}

const votes = (count: number) => `${count} ${count === 1 ? 'vote' : 'votes'}`;

/**
 * The total and the vote button in one circle, which fills when you vote.
 * Once voting has closed it is only a total.
 */
export function VoteCircle({ idea, userId, onVoted }: Props) {
  const [saving, setSaving] = useState(false);
  const [changed, setChanged] = useState(false);
  const [problem, setProblem] = useState('');

  async function changeVote() {
    if (saving) return;
    setSaving(true);
    setProblem('');
    try {
      const latest = await setVote(userId, idea.id, !idea.hasVoted);
      setChanged(true);
      onVoted(latest);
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

  if (idea.status !== 'open-for-votes') {
    return (
      <div className="vote">
        <p className="circle closed">
          <span className="count">{idea.voteCount}</span>{' '}
          {idea.voteCount === 1 ? 'vote' : 'votes'}
        </p>
        {idea.hasVoted && <p className="vote-note">You voted</p>}
      </div>
    );
  }

  return (
    <div className="vote">
      <button
        type="button"
        className="circle"
        aria-label={`Vote: ${idea.title}`}
        aria-pressed={idea.hasVoted}
        // Stays focusable while saving, so keyboard users keep their place.
        aria-disabled={saving}
        onClick={() => void changeVote()}
      >
        {/* A new key replays the animation, but only after a change. */}
        <span
          key={idea.voteCount}
          className={changed ? 'count count-changed' : 'count'}
        >
          {idea.voteCount}
        </span>
        <span>{idea.hasVoted ? 'Voted' : 'Vote'}</span>
      </button>
      {/* The button's name leaves out the total, so say it here. */}
      <span className="visually-hidden">{votes(idea.voteCount)}</span>
      <p className="vote-note" role="status">
        {changed && idea.hasVoted && 'Press to undo'}
        {changed && !idea.hasVoted && 'Vote removed'}
      </p>
      {problem && (
        <p className="vote-problem" role="alert">
          {problem}
        </p>
      )}
    </div>
  );
}
