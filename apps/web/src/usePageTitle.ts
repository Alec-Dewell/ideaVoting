import { useEffect } from 'react';

/** Names the browser tab, and puts the old name back afterwards. */
export function usePageTitle(title: string) {
  useEffect(() => {
    const before = document.title;
    document.title = `${title} - Idea Voting`;
    return () => {
      document.title = before;
    };
  }, [title]);
}
