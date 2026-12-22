import type { Idea } from '@idea-voting/shared';
import { Link } from 'react-router';
import { nameAreas } from './areas.ts';
import { useBoard, useIdeaLink } from './board.ts';
import { describeComments } from './describe.ts';
import { STATUS_NAMES } from './statuses.ts';
import { VoteCircle } from './VoteCircle.tsx';

export function IdeaCard({ idea }: { idea: Idea }) {
  const { user, onVoted } = useBoard();
  const linkTo = useIdeaLink();
  const open = idea.status === 'open-for-votes';
  return (
    <li className={`card ${idea.status}`}>
      <p className="card-top">
        <span>{nameAreas(idea)}</span>
        {!open && <b>{STATUS_NAMES[idea.status]}</b>}
      </p>
      <h3>
        {/* Remembers it was opened from here, so Close can go back. */}
        <Link to={linkTo(idea.id)} state={{ opened: true }}>
          {idea.title}
        </Link>
      </h3>
      {idea.publicSummary && <p className="summary">{idea.publicSummary}</p>}
      {idea.status === 'not-going-ahead' && (
        <p className="reason">{idea.reason ?? 'No reason given yet'}</p>
      )}
      <div className="card-foot">
        <p>
          {idea.hasVoted && !open
            ? 'You voted for this'
            : describeComments(idea.commentCount)}
        </p>
        <VoteCircle idea={idea} userId={user.id} onVoted={onVoted} />
      </div>
    </li>
  );
}
