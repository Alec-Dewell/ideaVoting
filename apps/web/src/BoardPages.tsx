import type { Idea } from '@idea-voting/shared';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Outlet, useLocation, useMatch, useSearchParams } from 'react-router';
import { getIdeas } from './api.ts';
import type { BoardContext } from './board.ts';
import { findFirstBoard } from './findFirstBoard.ts';
import { IdeaPanel } from './IdeaPanel.tsx';
import { LoadFailed } from './LoadFailed.tsx';
import { PageHeading } from './PageHeading.tsx';
import { Shell, type ShellProps } from './Shell.tsx';
import { useLoad } from './useLoad.ts';

/** Loads a board's ideas once and shares them with each page about it. */
export function BoardPages(props: ShellProps) {
  const [skipped, setSkipped] = useState<string[]>([]);
  const boardId =
    useMatch('/boards/:boardId/*')?.params.boardId ??
    findFirstBoard(props.user)?.id;

  if (!boardId) {
    return (
      <Shell {...props}>
        <PageHeading>Ideas</PageHeading>
        <p>You do not have access to any boards yet.</p>
      </Shell>
    );
  }
  return (
    <Board
      {...props}
      boardId={boardId}
      skipped={skipped}
      setSkipped={setSkipped}
    />
  );
}

type BoardProps = ShellProps &
  Pick<BoardContext, 'boardId' | 'skipped' | 'setSkipped'>;

function Board({ boardId, skipped, setSkipped, ...shell }: BoardProps) {
  const { user } = shell;
  const load = useCallback(
    (signal: AbortSignal) => getIdeas(user.id, boardId, signal),
    [user.id, boardId],
  );
  const { loaded, tryAgain, update } = useLoad(load);
  const [search] = useSearchParams();
  const openId = search.get('idea');

  const votesSaved = useRef(0);
  function onVoted(changed: Idea) {
    votesSaved.current += 1;
    update((ideas) =>
      ideas.map((idea) => (idea.id === changed.id ? changed : idea)),
    );
  }

  // Moving to another page checks for new ideas and votes in the background.
  const { pathname } = useLocation();
  const lastPath = useRef(pathname);
  useEffect(() => {
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    const controller = new AbortController();
    const before = votesSaved.current;
    load(controller.signal).then(
      (latest) => {
        // An answer from before your last vote would undo it on the page.
        const outOfDate = votesSaved.current !== before;
        if (!controller.signal.aborted && !outOfDate) update(() => latest);
      },
      () => {
        // The ideas already on the page are still useful, so keep them.
      },
    );
    return () => controller.abort();
  }, [pathname, load, update]);

  if (loaded.state === 'loading') {
    return (
      <Shell {...shell} boardId={boardId}>
        <p role="status">Loading ideas…</p>
      </Shell>
    );
  }
  if (loaded.state === 'failed') {
    return (
      <Shell {...shell} boardId={boardId}>
        <LoadFailed
          error={loaded.error}
          notFound="You cannot see this board, or it does not exist."
          onTryAgain={tryAgain}
        />
      </Shell>
    );
  }
  const ideas = loaded.data;
  const context: BoardContext = {
    user,
    boardId,
    ideas,
    onVoted,
    skipped,
    setSkipped,
  };
  return (
    <Shell {...shell} boardId={boardId} ideas={ideas}>
      <Outlet context={context} />
      {openId && (
        <IdeaPanel
          key={openId}
          idea={ideas.find(({ id }) => id === openId)}
          user={user}
          onVoted={onVoted}
        />
      )}
    </Shell>
  );
}
