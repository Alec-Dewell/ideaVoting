interface Props {
  message: string;
  onTryAgain: () => void;
}

export function LoadFailed({ message, onTryAgain }: Props) {
  return (
    <div role="alert">
      <p>{message}</p>
      <button type="button" onClick={onTryAgain}>
        Try again
      </button>
    </div>
  );
}
