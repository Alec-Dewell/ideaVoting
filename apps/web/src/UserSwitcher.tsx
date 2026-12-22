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

/** Shows who you are and lets you change it. IV-3 replaces it with sign-in. */
export function UserSwitcher({ users, current, onSwitch }: Props) {
  return (
    <label className="user-switcher">
      <span>Viewing as</span>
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
  );
}
