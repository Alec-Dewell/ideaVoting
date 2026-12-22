import type { CSSProperties, ReactNode } from 'react';

const MOST_DOTS = 90;
const MIDDLE = 84;
const INNER = 50;
const OUTER = 80;
const GOLDEN_ANGLE = 2.39996;

interface Props {
  count: number;
  /** Whether one of the dots is you. */
  mine: boolean;
  /** Plays the moment your dot joins the others. */
  joining?: boolean;
  /** What goes in the middle. */
  children: ReactNode;
}

/**
 * One dot for each person who voted. It is a picture of the total, so the
 * total must also be written in the middle for people who cannot see it.
 */
export function Crowd({ count, mine, joining = false, children }: Props) {
  const shown = Math.min(count, MOST_DOTS);
  // A big crowd stands closer together, so it never covers the text beside it.
  const room = Math.min(118, (OUTER ** 2 - INNER ** 2) / shown);
  const size = 4 * Math.sqrt(room / 118);
  const dots = Array.from({ length: shown }, (_, n) => {
    // Seeds in a sunflower grow like this, which keeps the dots evenly spread.
    const angle = n * GOLDEN_ANGLE;
    const distance = Math.sqrt(INNER ** 2 + (n + 1) * room);
    return {
      x: MIDDLE + distance * Math.cos(angle),
      y: MIDDLE + distance * Math.sin(angle),
    };
  });
  return (
    <div className={joining ? 'crowd joining' : 'crowd'}>
      <svg viewBox="0 0 168 168" aria-hidden="true">
        {dots.map(({ x, y }, n) => {
          const isMe = mine && n === dots.length - 1;
          return (
            <circle
              key={n}
              className={isMe ? 'me' : undefined}
              cx={x}
              cy={y}
              r={isMe ? size + 2.5 : size}
              style={{ '--n': n } as CSSProperties}
            />
          );
        })}
      </svg>
      {children}
    </div>
  );
}
