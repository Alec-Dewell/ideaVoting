import { DEFAULT_BOARD_ID } from '@idea-voting/shared';
import type { Database } from './database.ts';
import { boardAccess, boards, users } from './schema.ts';
import { addVote } from './votes.ts';

const BOARDS = [
  { id: DEFAULT_BOARD_ID, name: 'Front office', jiraProjectKey: 'FRONT' },
  { id: 'operations', name: 'Operations', jiraProjectKey: 'OPS' },
];

// Everyone here is made up.
const USERS: (typeof users.$inferInsert)[] = [
  {
    id: 'sam-staff',
    displayName: 'Sam Sample',
    role: 'staff',
    team: 'Blue team',
    jobTitle: 'Consultant',
    persona: 'Recruiter 0-12',
    isActive: true,
  },
  {
    id: 'terry-staff',
    displayName: 'Terry Test',
    role: 'staff',
    team: 'Green team',
    jobTitle: 'Senior consultant',
    persona: 'Recruiter 12+',
    isActive: true,
  },
  {
    id: 'pat-pm',
    displayName: 'Pat Placeholder',
    role: 'pm',
    team: 'Product team',
    jobTitle: 'Product manager',
    isActive: true,
  },
  {
    id: 'alex-admin',
    displayName: 'Alex Example',
    role: 'admin',
    team: 'Systems team',
    jobTitle: 'Systems administrator',
    persona: 'IT',
    isActive: true,
  },
  {
    id: 'lee-left',
    displayName: 'Lee Leaver',
    role: 'staff',
    team: 'Blue team',
    jobTitle: 'Consultant',
    persona: 'Recruiter 12+',
    isActive: false,
  },
];

const ACCESS = [
  { userId: 'sam-staff', boardId: 'front-office' },
  { userId: 'terry-staff', boardId: 'front-office' },
  { userId: 'terry-staff', boardId: 'operations' },
  { userId: 'pat-pm', boardId: 'front-office' },
  { userId: 'pat-pm', boardId: 'operations' },
  { userId: 'alex-admin', boardId: 'front-office' },
  { userId: 'alex-admin', boardId: 'operations' },
  { userId: 'lee-left', boardId: 'front-office' },
];

// The numbers are issue IDs of ideas in the fake Jira.
const VOTES: [userId: string, jiraIssueIds: string[]][] = [
  ['terry-staff', ['1001', '1004', '1008', '1009', '2002']],
  ['pat-pm', ['1001', '1003', '1006', '1009']],
  ['alex-admin', ['1004', '1008', '1012']],
  ['lee-left', ['1001', '1009']],
];

/** Fills an empty database with made-up data. Does nothing if it has people. */
export function seedIfEmpty(db: Database) {
  if (db.select().from(users).limit(1).get()) return;
  db.transaction((tx) => {
    tx.insert(boards).values(BOARDS).run();
    tx.insert(users).values(USERS).run();
    tx.insert(boardAccess).values(ACCESS).run();
  });
  for (const [userId, jiraIssueIds] of VOTES) {
    for (const jiraIssueId of jiraIssueIds) {
      addVote(db, { userId, jiraIssueId });
    }
  }
}
