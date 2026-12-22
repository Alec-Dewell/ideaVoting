import {
  DEFAULT_BOARD_ID,
  type CurrentUser,
  type Idea,
} from '@idea-voting/shared';
import { useCallback, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { getIdeas } from '../api.ts';
import { describeComments } from '../describeComments.ts';
import { LatestRelease } from '../LatestRelease.tsx';
import { LoadFailed } from '../LoadFailed.tsx';
import {
  readSort,
  readTab,
  SORTS,
  STATUS_NAMES,
  TABS,
  type Sort,
  type Tab,
} from '../statuses.ts';
import { useLoad } from '../useLoad.ts';
import { VoteCircle } from '../VoteCircle.tsx';

export function IdeaListPage({ user }: { user: CurrentUser }) {
  const params = useParams();
  const firstBoard =
    user.boards.find((board) => board.id === DEFAULT_BOARD_ID) ??
    user.boards[0];
  const boardId = params['boardId'] ?? firstBoard?.id;

  if (!boardId) {
    return (
      <main className="width">
        <h2>Ideas</h2>
        <p>You do not have access to any boards yet.</p>
      </main>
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
      <div className="hero">
        <div className="width">
          <div>
            <h2>{board ? `${board.name} ideas` : 'Ideas'}</h2>
            <p>
              Small changes that could make work easier. Vote for the ones that
              would help you.
            </p>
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
          {loaded.state === 'ready' && <LatestRelease ideas={loaded.data} />}
        </div>
      </div>

      <main className="width">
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
            <div className="toolbar">
              <nav aria-label="Idea status" className="tabs">
                {TABS.map((name) => (
                  <Link
                    key={name}
                    to={`/boards/${boardId}?status=${name}&sort=${sort}`}
                    aria-current={name === tab ? 'page' : undefined}
                  >
                    {STATUS_NAMES[name]}{' '}
                    <span>
                      {
                        loaded.data.filter((idea) => idea.status === name)
                          .length
                      }
                    </span>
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
            </div>
            <IdeaList
              // A new key works out the order again.
              key={`${tab} ${sort}`}
              ideas={loaded.data.filter((idea) => idea.status === tab)}
              sort={sort}
              tab={tab}
              userId={user.id}
              onVoted={(changed) =>
                update((ideas) =>
                  ideas.map((idea) =>
                    idea.id === changed.id ? changed : idea,
                  ),
                )
              }
            />
          </>
        )}
      </main>
    </>
  );
}

/** The API sends the newest first, and ideas with equal votes keep that order. */
const sortIdeas = (ideas: Idea[], sort: Sort) =>
  sort === 'votes'
    ? ideas.toSorted((a, b) => b.voteCount - a.voteCount)
    : ideas;

const EMPTY: Record<Tab, string> = {
  'open-for-votes':
    'Nothing is open for votes right now. See what is in progress instead.',
  'in-progress': 'Nothing is being worked on right now.',
  released: 'Nothing has been released in the last 12 months.',
};

interface IdeaListProps {
  ideas: Idea[];
  sort: Sort;
  tab: Tab;
  userId: string;
  onVoted: (idea: Idea) => void;
}

function IdeaList({ ideas, sort, tab, userId, onVoted }: IdeaListProps) {
  // Worked out once, so an idea does not jump away when you vote for it.
  const [order] = useState(() => sortIdeas(ideas, sort).map(({ id }) => id));
  if (ideas.length === 0) return <p className="empty">{EMPTY[tab]}</p>;
  return (
    <ul className="ideas">
      {order.map((id) => {
        const idea = ideas.find((candidate) => candidate.id === id);
        if (!idea) return null;
        return (
          <li key={id}>
            <VoteCircle idea={idea} userId={userId} onVoted={onVoted} />
            <div>
              <h3>
                <Link to={`/ideas/${id}`}>{idea.title}</Link>
              </h3>
              {idea.publicSummary && (
                <p className="summary">{idea.publicSummary}</p>
              )}
              <p className="quiet">{describeComments(idea.commentCount)}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
