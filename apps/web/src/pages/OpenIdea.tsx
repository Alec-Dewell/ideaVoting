import { useCallback } from 'react';
import { Navigate, useParams } from 'react-router';
import { getIdea } from '../api.ts';
import { findFirstBoard } from '../findFirstBoard.ts';
import { LoadFailed } from '../LoadFailed.tsx';
import { Shell, type ShellProps } from '../Shell.tsx';
import { useLoad } from '../useLoad.ts';

/** A short address for an idea. It finds the board and opens the idea there. */
export function OpenIdea(props: ShellProps) {
  const userId = props.user.id;
  const ideaId = useParams()['ideaId'] ?? '';
  const { loaded, tryAgain } = useLoad(
    useCallback(
      (signal: AbortSignal) => getIdea(userId, ideaId, signal),
      [userId, ideaId],
    ),
  );
  if (loaded.state === 'ready') {
    const { id, boardId, status } = loaded.data;
    const search = new URLSearchParams({ status, idea: id });
    return <Navigate to={`/boards/${boardId}/ideas?${search}`} replace />;
  }
  return (
    <Shell {...props} boardId={findFirstBoard(props.user)?.id}>
      {loaded.state === 'loading' ? (
        <p role="status">Loading the idea…</p>
      ) : (
        <LoadFailed
          error={loaded.error}
          notFound="You cannot see this idea, or it is no longer here."
          onTryAgain={tryAgain}
        />
      )}
    </Shell>
  );
}
