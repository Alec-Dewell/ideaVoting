import type { IdeaStatus } from '@idea-voting/shared';
import { BOARD_STATUSES } from './board-statuses.ts';

export const RELEASED_MONTHS_SHOWN = 12;

interface IdeaFacts {
  boardId: string;
  statusId: string;
  openToVoting: boolean;
  releasedAt: Date | null;
}

/** What a Jira status means in the app, or undefined if it is not in the settings. */
export function mapStatus(
  boardId: string,
  statusId: string,
): IdeaStatus | undefined {
  return BOARD_STATUSES[boardId]?.[statusId];
}

/** The status to show people, or null if the idea should be hidden. */
export function visibleStatus(idea: IdeaFacts, now: Date): IdeaStatus | null {
  const status = mapStatus(idea.boardId, idea.statusId);
  switch (status) {
    case undefined:
      return null;
    case 'open-for-votes':
      // Hidden until a PM has checked it and turned the flag on.
      return idea.openToVoting ? status : null;
    case 'in-progress':
      return status;
    case 'released': {
      if (!idea.releasedAt) return status;
      const lastShown = new Date(idea.releasedAt);
      lastShown.setUTCMonth(lastShown.getUTCMonth() + RELEASED_MONTHS_SHOWN);
      return now < lastShown ? status : null;
    }
    case 'not-going-ahead':
      // Shown only if suggested through the website, which IV-31 adds.
      return null;
  }
}
