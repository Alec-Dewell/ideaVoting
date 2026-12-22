import {
  DEFAULT_BOARD_ID,
  type CurrentUser,
  type Idea,
} from '@idea-voting/shared';
import { useCallback } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { getIdeas } from '../api.ts';
import { IdeaFacts } from '../IdeaFacts.tsx';
import { LoadFailed } from '../LoadFailed.tsx';
import {
  readSort,
  readTab,
  SORTS,
  STATUS_NAMES,
  TABS,
  type Sort,
} from '../statuses.ts';
import { useLoad } from '../useLoad.ts';
import { VoteButton } from '../VoteButton.tsx';

export function IdeaListPage({ user }: { user: CurrentUser }) {
  const params = useParams();
  const firstBoard =
    user.boards.find((board) => board.id === DEFAULT_BOARD_ID) ??
    user.boards[0];
  const boardId = params['boardId'] ?? firstBoard?.id;

  if (!boardId) {
    return (
      <>
        <h2>Ideas</h2>
        <p>You do not have access to any boards yet.</p>
      </>
    );
  }
  return <BoardIdeas user={user} boardId={boardId} />;
}

function BoardIdeas({ user, boardId }: { user: CurrentUser; boardId: string }) {
  const navigate = useNavigate();
  const [search, setSearch] = useSearchParams();
  const tab = readTab(search.get('status'));
  const sort = readSort(search.get('sort'));
  const { loaded, tryAgain, update } = useLoad(
    useCallback(
      (signal: AbortSignal) => getIdeas(user.id, boardId, signal),
      [user.id, boardId],
    ),
  );
  const board = user.boards.find(({ id }) => id === boardId);

  return (
    <>
      <div className="page-heading">
        <h2>{board ? `${board.name} ideas` : 'Ideas'}</h2>
        {user.boards.length > 1 && (
          <label>
            Board{' '}
            <select
              value={board?.id ?? ''}
              onChange={(event) =>
                void navigate(`/boards/${event.target.value}`)
              }
            >
              {!board && <option value="">Choose a board</option>}
              {user.boards.map(({ id, name }) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {loaded.state === 'loading' && <p role="status">Loading ideas…</p>}
      {loaded.state === 'failed' && (
        <LoadFailed
          error={loaded.error}
          notFound="You cannot see this board, or it does not exist."
          onTryAgain={tryAgain}
        />
      )}
      {loaded.state === 'ready' && (
        <>
          <nav aria-label="Idea status" className="tabs">
            {TABS.map((name) => (
              <Link
                key={name}
                to={`/boards/${boardId}?status=${name}&sort=${sort}`}
                aria-current={name === tab ? 'page' : undefined}
              >
                {STATUS_NAMES[name]} (
                {loaded.data.filter((idea) => idea.status === name).length})
              </Link>
            ))}
          </nav>
          <label>
            Sort by{' '}
            <select
              value={sort}
              onChange={(event) =>
                void setSearch({ status: tab, sort: event.target.value })
              }
            >
              {Object.entries(SORTS).map(([value, name]) => (
                <option key={value} value={value}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <IdeaList
            ideas={sortIdeas(
              loaded.data.filter((idea) => idea.status === tab),
              sort,
            )}
            userId={user.id}
            onVoted={(changed) =>
              update((ideas) =>
                ideas.map((idea) => (idea.id === changed.id ? changed : idea)),
              )
            }
          />
        </>
      )}
    </>
  );
}

/** The API sends the newest first, and ideas with equal votes keep that order. */
const sortIdeas = (ideas: Idea[], sort: Sort) =>
  sort === 'votes'
    ? ideas.toSorted((a, b) => b.voteCount - a.voteCount)
    : ideas;

interface IdeaListProps {
  ideas: Idea[];
  userId: string;
  onVoted: (idea: Idea) => void;
}

function IdeaList({ ideas, userId, onVoted }: IdeaListProps) {
  if (ideas.length === 0) return <p>There are no ideas here at the moment.</p>;
  return (
    <ul className="ideas">
      {ideas.map((idea) => (
        <li key={idea.id} className="card">
          <h3>
            <Link to={`/ideas/${idea.id}`}>{idea.title}</Link>
          </h3>
          {idea.publicSummary && <p>{idea.publicSummary}</p>}
          <IdeaFacts idea={idea} />
          <VoteButton idea={idea} userId={userId} onVoted={onVoted} />
        </li>
      ))}
    </ul>
  );
}
