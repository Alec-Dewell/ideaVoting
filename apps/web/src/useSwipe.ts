import { useState, type PointerEvent } from 'react';

/** How far a card must move, in pixels, before letting go counts. */
const FAR_ENOUGH = 100;

export type Way = 'left' | 'right';

/** Follows a finger or a mouse, and says which way the card was swiped. */
export function useSwipe(onSwipe: (way: Way) => void) {
  const [start, setStart] = useState<number>();
  const [moved, setMoved] = useState(0);

  function stop() {
    setStart(undefined);
    setMoved(0);
  }

  return {
    moved,
    handlers: {
      onPointerDown(event: PointerEvent<HTMLElement>) {
        const onControl = (event.target as Element).closest('button, a');
        if (onControl || !event.isPrimary || event.button !== 0) return;
        // Keeps following if the finger leaves the card.
        event.currentTarget.setPointerCapture(event.pointerId);
        setStart(event.clientX);
      },
      onPointerMove(event: PointerEvent<HTMLElement>) {
        if (start !== undefined) setMoved(event.clientX - start);
      },
      onPointerUp(event: PointerEvent<HTMLElement>) {
        if (start === undefined) return;
        const distance = event.clientX - start;
        stop();
        if (Math.abs(distance) >= FAR_ENOUGH) {
          onSwipe(distance > 0 ? 'right' : 'left');
        }
      },
      // For example, the browser decided this was scrolling.
      onPointerCancel: stop,
    },
  };
}
