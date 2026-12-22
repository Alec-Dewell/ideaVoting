import type { DemoUser, Role } from '@idea-voting/shared';

const ROLE_NAMES: Record<Role, string> = {
  staff: 'Staff',
  pm: 'Product manager',
  admin: 'Admin',
};

interface Props {
  users: DemoUser[];
  current: DemoUser;
  onSwitch: (userId: string) => void;
}

/** Stands in for signing in. IV-3 replaces it. */
export function UserSwitcher({ users, current, onSwitch }: Props) {
  return (
    <div className="user-switcher">
      <p data-testid="current-user">
        {current.displayName} ({ROLE_NAMES[current.role]})
      </p>
      <label>
        Switch user{' '}
        <select
          value={current.id}
          onChange={(event) => onSwitch(event.target.value)}
        >
          {users.map((user) => (
            <option key={user.id} value={user.id}>
              {user.displayName} ({ROLE_NAMES[user.role]})
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
