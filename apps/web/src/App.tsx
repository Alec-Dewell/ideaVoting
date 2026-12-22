import { useCallback, useState } from 'react';
import { ApiStatusError, getDemoUsers, getMe } from './api.ts';
import { LoadFailed } from './LoadFailed.tsx';
import { useLoad } from './useLoad.ts';
import { UserSwitcher } from './UserSwitcher.tsx';

const FIRST_USER_ID = 'sam-staff';
const STORAGE_KEY = 'demo-user';

/** Loads the current person and the people they can switch to. */
async function loadPeople(userId: string, signal: AbortSignal) {
  const [me, users] = await Promise.all([
    getMe(userId, signal),
    getDemoUsers(userId, signal),
  ]);
  return { me, users };
}

export function App() {
  const [userId, setUserId] = useState(
    () => localStorage.getItem(STORAGE_KEY) ?? FIRST_USER_ID,
  );
  const { loaded, tryAgain } = useLoad(
    useCallback((signal: AbortSignal) => loadPeople(userId, signal), [userId]),
  );

  function switchTo(id: string) {
    localStorage.setItem(STORAGE_KEY, id);
    setUserId(id);
  }

  if (loaded.state === 'failed') {
    // For example, the remembered person was removed by a database reset.
    const unknownUser =
      loaded.error instanceof ApiStatusError && loaded.error.status === 401;
    return (
      <main>
        <h1>Idea Voting</h1>
        <LoadFailed
          message={
            unknownUser
              ? 'The API does not know this user.'
              : 'Cannot reach the API. Check that it is running.'
          }
          onTryAgain={() => {
            if (unknownUser) switchTo(FIRST_USER_ID);
            tryAgain();
          }}
        />
      </main>
    );
  }

  return (
    <main>
      <h1>Idea Voting</h1>
      {loaded.state === 'loading' ? (
        <p role="status">Loading…</p>
      ) : (
        <UserSwitcher
          users={loaded.data.users}
          current={loaded.data.me}
          onSwitch={switchTo}
        />
      )}
    </main>
  );
}
