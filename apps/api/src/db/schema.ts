import { ROLES, VALUE_AREAS } from '@idea-voting/shared';
import { sql } from 'drizzle-orm';
import {
  check,
  index,
  integer,
  primaryKey,
  sqliteTable,
  text,
  type AnySQLiteColumn,
} from 'drizzle-orm/sqlite-core';

export const PERSONAS = [
  'Recruiter 0-12',
  'Recruiter 12+',
  'Billing Manager',
  'Non-Billing Manager',
  'Director',
  'Talent Development',
  'FP&A',
  'WFOps',
  'Transactional Finance',
  'IT',
] as const;
const VOTE_ACTIONS = ['added', 'removed'] as const;
const COMMENT_STATES = ['visible', 'archived', 'deleted'] as const;
const SENDING_STATES = ['pending', 'sent', 'failed'] as const;
const AUDIT_ACTIONS = ['edited', 'deleted', 'archived'] as const;

/** Makes the database itself refuse a value that is not on the list. */
function oneOf(
  name: string,
  column: AnySQLiteColumn,
  values: readonly string[],
) {
  const list = values.map((value) => `'${value}'`).join(', ');
  return check(name, sql`${column} in (${sql.raw(list)})`);
}

const time = (name: string) => integer(name, { mode: 'timestamp_ms' });

export const users = sqliteTable(
  'users',
  {
    id: text('id').primaryKey(),
    displayName: text('display_name').notNull(),
    role: text('role', { enum: ROLES }).notNull(),
    team: text('team').notNull(),
    jobTitle: text('job_title'),
    persona: text('persona', { enum: PERSONAS }),
    isActive: integer('is_active', { mode: 'boolean' }).notNull(),
  },
  (table) => [
    oneOf('users_role', table.role, ROLES),
    oneOf('users_persona', table.persona, PERSONAS),
  ],
);

export const boards = sqliteTable('boards', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  jiraProjectKey: text('jira_project_key').notNull().unique(),
});

export const boardAccess = sqliteTable(
  'board_access',
  {
    userId: text('user_id')
      .notNull()
      .references(() => users.id),
    boardId: text('board_id')
      .notNull()
      .references(() => boards.id),
  },
  (table) => [primaryKey({ columns: [table.userId, table.boardId] })],
);

/** A copy of what is in Jira. It can be deleted and rebuilt at any time. */
export const ideas = sqliteTable(
  'ideas',
  {
    jiraIssueId: text('jira_issue_id').primaryKey(),
    jiraKey: text('jira_key').notNull(),
    boardId: text('board_id')
      .notNull()
      .references(() => boards.id),
    title: text('title').notNull(),
    publicSummary: text('public_summary'),
    statusId: text('status_id').notNull(),
    reason: text('reason'),
    createdAt: time('created_at').notNull(),
    lastRefreshedAt: time('last_refreshed_at').notNull(),
    openToVoting: integer('open_to_voting', { mode: 'boolean' }).notNull(),
    reach: integer('reach'),
    releasedAt: time('released_at'),
  },
  (table) => [
    check('ideas_reach', sql`${table.reach} between 1 and 5`),
    index('ideas_board').on(table.boardId),
  ],
);

export const ideaValueAreas = sqliteTable(
  'idea_value_areas',
  {
    jiraIssueId: text('jira_issue_id')
      .notNull()
      .references(() => ideas.jiraIssueId, { onDelete: 'cascade' }),
    valueArea: text('value_area', { enum: VALUE_AREAS }).notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.jiraIssueId, table.valueArea] }),
    oneOf('idea_value_areas_value_area', table.valueArea, VALUE_AREAS),
  ],
);

/**
 * Current votes only. The primary key is what stops a second vote.
 *
 * Votes, vote history and comments are deliberately not linked to the ideas
 * table, so the copy of ideas can be deleted without losing them.
 */
export const votes = sqliteTable(
  'votes',
  {
    userId: text('user_id')
      .notNull()
      .references(() => users.id),
    jiraIssueId: text('jira_issue_id').notNull(),
    votedAt: time('voted_at').notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.jiraIssueId] }),
    index('votes_idea').on(table.jiraIssueId),
  ],
);

/** Every vote added or removed. Only ever add rows to this table. */
export const voteHistory = sqliteTable(
  'vote_history',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    userId: text('user_id')
      .notNull()
      .references(() => users.id),
    jiraIssueId: text('jira_issue_id').notNull(),
    action: text('action', { enum: VOTE_ACTIONS }).notNull(),
    createdAt: time('created_at').notNull(),
  },
  (table) => [
    oneOf('vote_history_action', table.action, VOTE_ACTIONS),
    index('vote_history_idea').on(table.jiraIssueId),
  ],
);

export const comments = sqliteTable(
  'comments',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id),
    jiraIssueId: text('jira_issue_id').notNull(),
    text: text('text').notNull(),
    createdAt: time('created_at').notNull(),
    editedAt: time('edited_at'),
    state: text('state', { enum: COMMENT_STATES }).notNull(),
    jiraInsightId: text('jira_insight_id'),
    sendingState: text('sending_state', { enum: SENDING_STATES }).notNull(),
  },
  (table) => [
    oneOf('comments_state', table.state, COMMENT_STATES),
    oneOf('comments_sending_state', table.sendingState, SENDING_STATES),
    index('comments_idea').on(table.jiraIssueId),
  ],
);

/** What happened to comments. Only ever add rows to this table. */
export const auditLog = sqliteTable(
  'audit_log',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    userId: text('user_id')
      .notNull()
      .references(() => users.id),
    action: text('action', { enum: AUDIT_ACTIONS }).notNull(),
    commentId: text('comment_id')
      .notNull()
      .references(() => comments.id),
    createdAt: time('created_at').notNull(),
  },
  (table) => [oneOf('audit_log_action', table.action, AUDIT_ACTIONS)],
);
