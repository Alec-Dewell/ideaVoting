import { useCallback } from 'react';
import { getVoters } from './api.ts';
import { LoadFailed } from './LoadFailed.tsx';
import { useLoad } from './useLoad.ts';

/** Who voted for an idea. The API answers PMs and admins only. */
export function Voters({ userId, ideaId }: { userId: string; ideaId: string }) {
  const { loaded, tryAgain } = useLoad(
    useCallback(
      (signal: AbortSignal) => getVoters(userId, ideaId, signal),
      [userId, ideaId],
    ),
  );

  return (
    <section>
      <h3>Who voted</h3>
      {loaded.state === 'loading' && <p>Loading names…</p>}
      {loaded.state === 'failed' && (
        <LoadFailed error={loaded.error} onTryAgain={tryAgain} />
      )}
      {loaded.state === 'ready' &&
        (loaded.data.length === 0 ? (
          <p>Nobody has voted yet.</p>
        ) : (
          <ul aria-label="Voters">
            {loaded.data.map((voter) => (
              <li key={voter.userId}>{voter.displayName}</li>
            ))}
          </ul>
        ))}
    </section>
  );
}
