import { useCallback, useState } from 'react';
import { Link, Route, Routes, useNavigate } from 'react-router';
import { ApiStatusError, getDemoUsers, getMe } from './api.ts';
import { LoadFailed } from './LoadFailed.tsx';
import { IdeaListPage } from './pages/IdeaListPage.tsx';
import { IdeaPage } from './pages/IdeaPage.tsx';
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
  const navigate = useNavigate();
  const [userId, setUserId] = useState(
    () => localStorage.getItem(STORAGE_KEY) ?? FIRST_USER_ID,
  );
  const { loaded, tryAgain } = useLoad(
    useCallback((signal: AbortSignal) => loadPeople(userId, signal), [userId]),
  );

  function switchTo(id: string) {
    localStorage.setItem(STORAGE_KEY, id);
    setUserId(id);
    // The new person may not be able to see the page the last one was on.
    void navigate('/');
  }

  function retry() {
    // For example, the remembered person was removed by a database reset.
    const unknownUser =
      loaded.state === 'failed' &&
      loaded.error instanceof ApiStatusError &&
      loaded.error.status === 401;
    if (unknownUser) switchTo(FIRST_USER_ID);
    tryAgain();
  }

  return (
    <>
      <header>
        <div className="width">
          <h1>
            <Link to="/">Idea Voting</Link>
          </h1>
          {loaded.state === 'ready' && (
            <UserSwitcher
              users={loaded.data.users}
              current={loaded.data.me}
              onSwitch={switchTo}
            />
          )}
        </div>
      </header>
      {loaded.state === 'loading' && (
        <main className="width">
          <p role="status">Loading…</p>
        </main>
      )}
      {loaded.state === 'failed' && (
        <main className="width">
          <LoadFailed error={loaded.error} onTryAgain={retry} />
        </main>
      )}
      {loaded.state === 'ready' && (
        <Routes>
          <Route path="/" element={<IdeaListPage user={loaded.data.me} />} />
          <Route
            path="/boards/:boardId"
            element={<IdeaListPage user={loaded.data.me} />}
          />
          <Route
            path="/ideas/:ideaId"
            element={<IdeaPage user={loaded.data.me} />}
          />
          <Route
            path="*"
            element={
              <main className="width">
                <p>This page does not exist.</p>
              </main>
            }
          />
        </Routes>
      )}
    </>
  );
}
