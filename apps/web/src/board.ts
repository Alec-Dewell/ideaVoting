import type { CurrentUser, Idea } from '@idea-voting/shared';
import { useLocation, useOutletContext } from 'react-router';

/** What every page about a board can use. BoardPages.tsx provides it. */
export interface BoardContext {
  user: CurrentUser;
  boardId: string;
  ideas: Idea[];
  /** Puts an idea, as the API now has it, back in the list. */
  onVoted: (idea: Idea) => void;
  /** Ideas skipped since the page was opened. They are not saved anywhere. */
  skipped: string[];
  setSkipped: (ids: string[]) => void;
}

export const useBoard = () => useOutletContext<BoardContext>();

/** The address that opens an idea beside the page you are on. */
export function useIdeaLink() {
  const { search } = useLocation();
  return (id: string) => {
    const params = new URLSearchParams(search);
    params.set('idea', id);
    return { search: params.toString() };
  };
}
