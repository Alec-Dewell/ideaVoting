import { useCallback, useEffect, useState } from 'react';

type Loaded<T> =
  | { state: 'loading' }
  | { state: 'ready'; data: T }
  | { state: 'failed'; error: unknown };

/**
 * Loads something when a component appears, and again when `load` changes.
 * Wrap `load` in `useCallback`, or it will change every time.
 */
export function useLoad<T>(load: (signal: AbortSignal) => Promise<T>) {
  const [attempt, setAttempt] = useState(0);
  const [latest, setLatest] = useState<{
    load: typeof load;
    attempt: number;
    result: Loaded<T>;
  }>();

  useEffect(() => {
    const controller = new AbortController();
    const finish = (result: Loaded<T>) => {
      // A cancelled request is not a failure, and its answer is out of date.
      if (!controller.signal.aborted) setLatest({ load, attempt, result });
    };
    load(controller.signal).then(
      (data) => finish({ state: 'ready', data }),
      (error: unknown) => finish({ state: 'failed', error }),
    );
    return () => controller.abort();
  }, [load, attempt]);

  const tryAgain = useCallback(() => setAttempt((n) => n + 1), []);
  /** Changes what was loaded, for example after saving something. */
  const update = useCallback((change: (data: T) => T) => {
    setLatest((now) =>
      now?.result.state === 'ready'
        ? { ...now, result: { ...now.result, data: change(now.result.data) } }
        : now,
    );
  }, []);

  const isCurrent = latest?.load === load && latest.attempt === attempt;
  const loaded: Loaded<T> = isCurrent ? latest.result : { state: 'loading' };
  return { loaded, tryAgain, update };
}
