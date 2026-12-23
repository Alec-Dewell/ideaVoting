import type { CurrentUser, DemoUser, Idea } from '@idea-voting/shared';
import type { ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { AreaLinks } from './AreaLinks.tsx';
import { UserSwitcher } from './UserSwitcher.tsx';

export interface ShellProps {
  user: CurrentUser;
  users: DemoUser[];
  onSwitch: (userId: string) => void;
}

const ICONS = {
  forYou: 'M4 11l8-7 8 7v9H4z',
  ideas: 'M4 6h16M4 12h16M4 18h16',
  activity: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 21c0-4 4-6 8-6s8 2 8 6',
};

function MenuLink(props: {
  to: string;
  icon: keyof typeof ICONS;
  current: boolean;
  children: string;
}) {
  return (
    <Link to={props.to} aria-current={props.current ? 'page' : undefined}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d={ICONS[props.icon]} />
      </svg>
      {props.children}
    </Link>
  );
}

/** The menu around every page. On a phone, part of it moves to the bottom. */
export function Shell(
  props: ShellProps & {
    boardId?: string | undefined;
    ideas?: Idea[];
    children: ReactNode;
  },
) {
  const { user, users, onSwitch, boardId, ideas = [], children } = props;
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const board = user.boards.find(({ id }) => id === boardId);
  const home = `/boards/${boardId}`;

  function changeBoard(id: string) {
    // Stays on the same page, for example All ideas.
    const page = /^\/boards\/[^/]+(\/.+)/.exec(pathname)?.[1] ?? '';
    void navigate(`/boards/${id}${page}`);
  }

  return (
    <div className="shell">
      <a className="skip-link" href="#content">
        Skip to the page
      </a>
      <header>
        <p className="brand">
          <Link to="/">Idea Voting</Link>
        </p>
        {user.boards.length > 1 && (
          <label className="board">
            <span>Board</span>
            <select
              value={board?.id ?? ''}
              onChange={(event) => changeBoard(event.target.value)}
            >
              {!board && <option value="">Choose a board</option>}
              {user.boards.map(({ id, name }) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        )}
        {board && (
          <nav aria-label="Main">
            <ul className="menu">
              <li>
                <MenuLink
                  to={home}
                  icon="forYou"
                  // The plain address of the app shows this page too.
                  current={pathname === home || pathname === '/'}
                >
                  For you
                </MenuLink>
              </li>
              <li>
                <MenuLink
                  to={`${home}/ideas`}
                  icon="ideas"
                  current={pathname === `${home}/ideas`}
                >
                  All ideas
                </MenuLink>
                <AreaLinks boardId={board.id} ideas={ideas} />
              </li>
              <li>
                <MenuLink
                  to={`${home}/activity`}
                  icon="activity"
                  current={pathname === `${home}/activity`}
                >
                  Your activity
                </MenuLink>
              </li>
            </ul>
          </nav>
        )}
        <UserSwitcher users={users} current={user} onSwitch={onSwitch} />
      </header>
      <main id="content" tabIndex={-1}>
        {children}
      </main>
    </div>
  );
}
