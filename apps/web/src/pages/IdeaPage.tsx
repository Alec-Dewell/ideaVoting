import type { CurrentUser } from '@idea-voting/shared';
import { useCallback } from 'react';
import { Link, useParams } from 'react-router';
import { getIdea } from '../api.ts';
import { IdeaFacts } from '../IdeaFacts.tsx';
import { LoadFailed } from '../LoadFailed.tsx';
import { useLoad } from '../useLoad.ts';

export function IdeaPage({ user }: { user: CurrentUser }) {
  const ideaId = useParams()['ideaId'] ?? '';
  const { loaded, tryAgain } = useLoad(
    useCallback(
      (signal: AbortSignal) => getIdea(user.id, ideaId, signal),
      [user.id, ideaId],
    ),
  );

  if (loaded.state === 'loading') return <p role="status">Loading the idea…</p>;
  if (loaded.state === 'failed') {
    return (
      <>
        <LoadFailed
          error={loaded.error}
          notFound="You cannot see this idea, or it is no longer here."
          onTryAgain={tryAgain}
        />
        <p>
          <Link to="/">Back to ideas</Link>
        </p>
      </>
    );
  }

  const idea = loaded.data;
  return (
    <>
      <p>
        <Link to={`/boards/${idea.boardId}?status=${idea.status}`}>
          Back to ideas
        </Link>
      </p>
      <article className="card">
        <h2>{idea.title}</h2>
        {idea.publicSummary && <p>{idea.publicSummary}</p>}
        <IdeaFacts idea={idea} />
        <p>
          <a href={idea.jiraUrl} target="_blank" rel="noreferrer">
            See this idea in Jira (opens in a new tab)
          </a>
        </p>
      </article>
    </>
  );
}
