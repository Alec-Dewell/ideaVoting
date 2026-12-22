import type { Idea } from '@idea-voting/shared';
import { Link } from 'react-router';

/** Says who voted, and includes you if you did. */
function describeVotes({ voteCount, hasVoted }: Idea) {
  if (voteCount === 0) return '';
  if (!hasVoted) {
    return voteCount === 1
      ? 'One person voted for it.'
      : `${voteCount} people voted for it.`;
  }
  const others = voteCount - 1;
  if (others === 0) return 'You voted for it.';
  return `You and ${others === 1 ? 'one other' : `${others} others`} voted for it.`;
}

/** Shows that votes lead to change: the last idea on the board to go live. */
export function LatestRelease({ ideas }: { ideas: Idea[] }) {
  const latest = ideas
    .filter((idea) => idea.status === 'released' && idea.releasedAt)
    .toSorted((a, b) => (b.releasedAt ?? '').localeCompare(a.releasedAt ?? ''))
    .at(0);
  if (!latest) return null;
  return (
    <p className="latest">
      <span>Now live</span>
      <Link to={`/ideas/${latest.id}`}>{latest.title}</Link>
      <span>{describeVotes(latest)}</span>
    </p>
  );
}
