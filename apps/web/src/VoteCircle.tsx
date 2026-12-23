import type { Idea } from '@idea-voting/shared';
import { useState } from 'react';
import { Crowd } from './Crowd.tsx';
import { describeVotes } from './describe.ts';
import { useVote } from './useVote.ts';

interface Props {
  idea: Idea;
  userId: string;
  /** Receives the idea as the API now has it, with the new total. */
  onVoted: (idea: Idea) => void;
}

/**
 * The total and the vote button in one circle, with a dot for each voter.
 * Once voting has closed it is only a total.
 */
export function VoteCircle({ idea, userId, onVoted }: Props) {
  const { vote, saving, problem } = useVote(userId);
  const [changed, setChanged] = useState(false);
  const open = idea.status === 'open-for-votes';

  async function changeVote() {
    const latest = await vote(idea.id, !idea.hasVoted);
    if (!latest) return;
    setChanged(true);
    onVoted(latest);
  }

  return (
    <div className="vote">
      <Crowd count={idea.voteCount} mine={idea.hasVoted}>
        {open ? (
          <button
            type="button"
            className="circle"
            aria-label={`Vote: ${idea.title}`}
            aria-pressed={idea.hasVoted}
            // Stays focusable while saving, so keyboard users keep their place.
            aria-disabled={saving}
            onClick={() => void changeVote()}
          >
            <span className="count">{idea.voteCount}</span>
            <span>{idea.hasVoted ? 'Voted' : 'Vote'}</span>
          </button>
        ) : (
          <p className="circle closed">
            <span className="count">{idea.voteCount}</span>{' '}
            {idea.voteCount === 1 ? 'vote' : 'votes'}
          </p>
        )}
      </Crowd>
      {/* The button's name leaves out the total, so say it here. */}
      {open && (
        <span className="visually-hidden">{describeVotes(idea.voteCount)}</span>
      )}
      <p className="visually-hidden" role="status">
        {changed && open && (idea.hasVoted ? 'Vote counted' : 'Vote removed')}
      </p>
      {problem && <p role="alert">{problem}</p>}
    </div>
  );
}
