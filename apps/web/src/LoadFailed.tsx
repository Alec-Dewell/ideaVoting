import { ApiStatusError } from './api.ts';

interface Props {
  error: unknown;
  /** What to say when the API answers that there is nothing to show. */
  notFound?: string;
  onTryAgain: () => void;
}

export function LoadFailed({ error, notFound, onTryAgain }: Props) {
  const status = error instanceof ApiStatusError ? error.status : undefined;
  // Trying again will not help, so there is no button.
  if (status === 404 && notFound) return <p role="alert">{notFound}</p>;

  let message = 'Cannot reach the API. Check that it is running.';
  if (status === 401) message = 'The API does not know this user.';
  return (
    <div role="alert">
      <p>{message}</p>
      <button type="button" onClick={onTryAgain}>
        Try again
      </button>
    </div>
  );
}
