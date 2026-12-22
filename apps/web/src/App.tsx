import { useEffect, useState } from 'react';
import { getHealth } from './api.ts';

type Connection = 'checking' | 'connected' | 'failed';

export function App() {
  const [connection, setConnection] = useState<Connection>('checking');
  const [attempt, setAttempt] = useState(0);

  // Runs when the page opens, and again each time `attempt` changes.
  useEffect(() => {
    const controller = new AbortController();
    getHealth(controller.signal)
      .then(() => setConnection('connected'))
      .catch(() => {
        // A cancelled request is not a failure.
        if (!controller.signal.aborted) setConnection('failed');
      });
    return () => controller.abort();
  }, [attempt]);

  function tryAgain() {
    setConnection('checking');
    setAttempt(attempt + 1);
  }

  return (
    <main>
      <h1>Idea Voting</h1>
      {connection === 'failed' ? (
        <div role="alert">
          <p>Cannot reach the API. Check that it is running.</p>
          <button type="button" onClick={tryAgain}>
            Try again
          </button>
        </div>
      ) : (
        <p role="status">
          {connection === 'checking'
            ? 'Checking the API…'
            : 'Connected to the API.'}
        </p>
      )}
    </main>
  );
}
