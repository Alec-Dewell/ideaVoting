import { DEFAULT_BOARD_ID, type CurrentUser } from '@idea-voting/shared';

/** The board someone sees when they open the app. */
export const findFirstBoard = ({ boards }: CurrentUser) =>
  boards.find(({ id }) => id === DEFAULT_BOARD_ID) ?? boards[0];
