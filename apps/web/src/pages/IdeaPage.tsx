import type { CurrentUser } from '@idea-voting/shared';
import { useCallback } from 'react';
import { Link, useParams } from 'react-router';
import { getIdea } from '../api.ts';
import { describeComments } from '../describeComments.ts';
import { Journey } from '../Journey.tsx';
import { LoadFailed } from '../LoadFailed.tsx';
import { useLoad } from '../useLoad.ts';
import { VoteCircle } from '../VoteCircle.tsx';
import { Voters } from '../Voters.tsx';

export function IdeaPage({ user }: { user: CurrentUser }) {
  const ideaId = useParams()['ideaId'] ?? '';
  const { loaded, tryAgain, update } = useLoad(
    useCallback(
      (signal: AbortSignal) => getIdea(user.id, ideaId, signal),
      [user.id, ideaId],
    ),
  );

  if (loaded.state === 'loading') {
    return (
      <main className="width">
        <p role="status">Loading the idea…</p>
      </main>
    );
  }
  if (loaded.state === 'failed') {
    return (
      <main className="width">
        <LoadFailed
          error={loaded.error}
          notFound="You cannot see this idea, or it is no longer here."
          onTryAgain={tryAgain}
        />
        <p>
          <Link to="/">Back to ideas</Link>
        </p>
      </main>
    );
  }

  const idea = loaded.data;
  return (
    <main className="width">
      <p>
        <Link to={`/boards/${idea.boardId}?status=${idea.status}`}>
          Back to ideas
        </Link>
      </p>
      <article className="idea">
        <div>
          <h2>{idea.title}</h2>
          {idea.publicSummary && <p className="lead">{idea.publicSummary}</p>}
        </div>
        <VoteCircle
          idea={idea}
          userId={user.id}
          onVoted={(changed) => update(() => changed)}
        />
        <div className="details">
          <Journey idea={idea} />
          <dl>
            {idea.valueAreas.length > 0 && (
              <div>
                <dt>Improves</dt>
                <dd>{idea.valueAreas.join(', ')}</dd>
              </div>
            )}
            {idea.reach !== null && (
              <div>
                <dt>Reach</dt>
                <dd>{idea.reach} out of 5</dd>
              </div>
            )}
            <div>
              <dt>Comments</dt>
              <dd>{describeComments(idea.commentCount)}</dd>
            </div>
          </dl>
          {user.role !== 'staff' && (
            // A new key loads the names again when the total changes.
            <Voters key={idea.voteCount} userId={user.id} ideaId={idea.id} />
          )}
          <p>
            <a href={idea.jiraUrl} target="_blank" rel="noreferrer">
              See this idea in Jira (opens in a new tab)
            </a>
          </p>
        </div>
      </article>
    </main>
  );
}
