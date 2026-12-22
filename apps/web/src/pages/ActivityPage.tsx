import type { Idea, IdeaStatus } from '@idea-voting/shared';
import { Link } from 'react-router';
import { useBoard, useIdeaLink } from '../board.ts';
import { PageHeading } from '../PageHeading.tsx';
import { STATUS_NAMES, STEPS } from '../statuses.ts';

/** How far an idea has got, counting from 1. Ideas that stopped are 0. */
const stepsReached = (idea: Idea) =>
  STEPS.findIndex((step) => step === idea.status) + 1;

/** What happened to the ideas you voted for. */
export function ActivityPage() {
  const { ideas, boardId } = useBoard();
  const linkTo = useIdeaLink();
  const voted = ideas
    .filter((idea) => idea.hasVoted)
    .toSorted((a, b) => stepsReached(b) - stepsReached(a));
  const count = (status: IdeaStatus) =>
    voted.filter((idea) => idea.status === status).length;

  return (
    <>
      <PageHeading>Your activity</PageHeading>
      {voted.length > 0 ? (
        <p className="lead">
          You voted for {voted.length} {voted.length === 1 ? 'idea' : 'ideas'}.{' '}
          {count('in-progress')} in progress and {count('released')} released.
        </p>
      ) : (
        <p>
          You have not voted on this board yet.{' '}
          <Link to={`/boards/${boardId}`}>Find an idea you want</Link>
        </p>
      )}
      {voted.length > 0 && (
        <ul className="rows" aria-label="Ideas you voted for">
          {voted.map((idea) => (
            <li key={idea.id}>
              <div>
                <Link to={linkTo(idea.id)} state={{ opened: true }}>
                  {idea.title}
                </Link>
                {idea.status === 'not-going-ahead' ? (
                  <p className="quiet">
                    {idea.reason ?? 'No reason given yet'}
                  </p>
                ) : (
                  <div className="steps" aria-hidden="true">
                    {STEPS.map((step, index) => (
                      <i
                        key={step}
                        className={
                          index < stepsReached(idea) ? 'reached' : undefined
                        }
                      />
                    ))}
                  </div>
                )}
              </div>
              <span className={`tag ${idea.status}`}>
                {STATUS_NAMES[idea.status]}
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
