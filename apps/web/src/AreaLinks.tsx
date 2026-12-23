import type { Idea } from '@idea-voting/shared';
import { Link, useMatch, useSearchParams } from 'react-router';
import { AREA_NAMES, areasInUse, readArea } from './areas.ts';

interface Props {
  boardId: string;
  ideas: Idea[];
}

/** Links that show the ideas for one value area. */
export function AreaLinks({ boardId, ideas }: Props) {
  const page = `/boards/${boardId}/ideas`;
  const onPage = useMatch(page) !== null;
  const [search] = useSearchParams();
  const chosen = readArea(search.get('area'));
  const browsing = onPage && !search.get('q');

  /** Keeps the status and sort order when you change area. */
  function linkTo(area?: string) {
    const params = new URLSearchParams();
    for (const name of ['status', 'sort']) {
      const value = search.get(name);
      if (onPage && value) params.set(name, value);
    }
    if (area) params.set('area', area);
    return { pathname: page, search: params.toString() };
  }

  return (
    <ul className="areas" aria-label="What it improves">
      <li>
        <Link to={linkTo()} aria-current={browsing && !chosen}>
          Everything
        </Link>
      </li>
      {areasInUse(ideas).map((area) => (
        <li key={area}>
          <Link to={linkTo(area)} aria-current={browsing && chosen === area}>
            {AREA_NAMES[area]}
          </Link>
        </li>
      ))}
    </ul>
  );
}
