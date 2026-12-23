import type { Idea, IdeaStatus } from '@idea-voting/shared';
import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { AreaLinks } from '../AreaLinks.tsx';
import { readArea } from '../areas.ts';
import { useBoard } from '../board.ts';
import { IdeaCard } from '../IdeaCard.tsx';
import { PageHeading } from '../PageHeading.tsx';
import {
  readSort,
  readTab,
  SORTS,
  STATUS_NAMES,
  TABS,
  type Sort,
} from '../statuses.ts';

const EMPTY: Record<IdeaStatus, string> = {
  'open-for-votes': 'Nothing is open for votes here right now.',
  'in-progress': 'Nothing is being worked on here right now.',
  released: 'Nothing has been released here in the last 12 months.',
  'not-going-ahead': 'Nothing has been turned down here.',
};

/** Finds ideas with every word, in any order. */
function matches(idea: Idea, query: string) {
  const text = `${idea.title} ${idea.publicSummary ?? ''}`.toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .every((word) => text.includes(word));
}

export function AllIdeasPage() {
  const { boardId, ideas } = useBoard();
  const [search, setSearch] = useSearchParams();
  const tab = readTab(search.get('status'));
  const sort = readSort(search.get('sort'));
  const area = readArea(search.get('area'));
  const query = (search.get('q') ?? '').trim();

  const inArea = area
    ? ideas.filter((idea) => idea.valueAreas.includes(area))
    : ideas;
  // A search looks everywhere, so it ignores the status and the area.
  const shown = query
    ? ideas.filter((idea) => matches(idea, query))
    : inArea.filter((idea) => idea.status === tab);

  const linkTo = (status: IdeaStatus) =>
    `?${new URLSearchParams({ status, sort, ...(area && { area }) })}`;

  return (
    <>
      <PageHeading>All ideas</PageHeading>
      <div className="toolbar">
        <nav aria-label="Idea status" className="tabs">
          {TABS.map((name) => (
            <Link
              key={name}
              to={linkTo(name)}
              aria-current={!query && name === tab}
            >
              {STATUS_NAMES[name]}{' '}
              <span>
                {inArea.filter((idea) => idea.status === name).length}
              </span>
            </Link>
          ))}
        </nav>
        <SearchBox
          query={query}
          onSearch={(q) =>
            void setSearch(
              (params) => {
                // Keeps the list you were on, for when the search is cleared.
                if (q) params.set('q', q);
                else params.delete('q');
                return params;
              },
              { replace: true },
            )
          }
        />
        <label>
          <span className="visually-hidden">Sort by</span>
          <select
            value={sort}
            onChange={(event) =>
              void setSearch(
                (params) => {
                  params.set('sort', event.target.value);
                  return params;
                },
                { replace: true },
              )
            }
          >
            {Object.entries(SORTS).map(([value, name]) => (
              <option key={value} value={value}>
                {name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="phone-only">
        <AreaLinks boardId={boardId} ideas={ideas} />
      </div>
      <p className="visually-hidden" role="status">
        {query && `${shown.length} found`}
      </p>
      {shown.length === 0 ? (
        <p>{query ? `No ideas match “${query}”.` : EMPTY[tab]}</p>
      ) : (
        <Cards
          // A new key works out the order again.
          key={query ? `search ${sort}` : `${tab} ${area} ${sort}`}
          ideas={shown}
          sort={sort}
        />
      )}
    </>
  );
}

function SearchBox(props: { query: string; onSearch: (q: string) => void }) {
  const { query, onSearch } = props;
  const input = useRef<HTMLInputElement>(null);
  // Follows the address, for example after going back, but never while typing.
  useEffect(() => {
    const box = input.current;
    if (box && box !== document.activeElement) box.value = query;
  }, [query]);
  return (
    <input
      ref={input}
      type="search"
      aria-label="Search every idea"
      placeholder="Search every idea"
      defaultValue={query}
      onChange={(event) => onSearch(event.target.value)}
    />
  );
}

function Cards({ ideas, sort }: { ideas: Idea[]; sort: Sort }) {
  const { ideas: everyIdea } = useBoard();
  // Remembers the totals, so an idea does not jump away when you vote for it.
  const [totals] = useState(
    () => new Map(everyIdea.map((idea) => [idea.id, idea.voteCount])),
  );
  const total = (idea: Idea) => totals.get(idea.id) ?? 0;
  // The API sends the newest first, and equal totals keep that order.
  const ordered =
    sort === 'votes' ? ideas.toSorted((a, b) => total(b) - total(a)) : ideas;
  return (
    <ul className="cards lead-first">
      {ordered.map((idea) => (
        <IdeaCard key={idea.id} idea={idea} />
      ))}
    </ul>
  );
}
