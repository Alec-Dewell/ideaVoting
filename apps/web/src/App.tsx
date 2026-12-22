import { useCallback, useState } from 'react';
import { Route, Routes, useNavigate } from 'react-router';
import { ApiStatusError, getDemoUsers, getMe } from './api.ts';
import { BoardPages } from './BoardPages.tsx';
import { findFirstBoard } from './findFirstBoard.ts';
import { LoadFailed } from './LoadFailed.tsx';
import { PageHeading } from './PageHeading.tsx';
import { ActivityPage } from './pages/ActivityPage.tsx';
import { AllIdeasPage } from './pages/AllIdeasPage.tsx';
import { ForYouPage } from './pages/ForYouPage.tsx';
import { OpenIdea } from './pages/OpenIdea.tsx';
import { Shell } from './Shell.tsx';
import { useLoad } from './useLoad.ts';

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

  if (loaded.state === 'loading') {
    return <p role="status">Loading…</p>;
  }
  if (loaded.state === 'failed') {
    return <LoadFailed error={loaded.error} onTryAgain={retry} />;
  }
  const shell = {
    user: loaded.data.me,
    users: loaded.data.users,
    onSwitch: switchTo,
  };
  return (
    // A new key forgets what the last person skipped.
    <Routes key={userId}>
      <Route element={<BoardPages {...shell} />}>
        <Route path="/" element={<ForYouPage />} />
        <Route path="/boards/:boardId" element={<ForYouPage />} />
        <Route path="/boards/:boardId/ideas" element={<AllIdeasPage />} />
        <Route path="/boards/:boardId/activity" element={<ActivityPage />} />
      </Route>
      <Route path="/ideas/:ideaId" element={<OpenIdea {...shell} />} />
      <Route
        path="*"
        element={
          <Shell {...shell} boardId={findFirstBoard(shell.user)?.id}>
            <PageHeading>This page does not exist</PageHeading>
          </Shell>
        }
      />
    </Routes>
  );
}
