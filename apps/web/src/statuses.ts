import type { IdeaStatus } from '@idea-voting/shared';

export const STATUS_NAMES: Record<IdeaStatus, string> = {
  'open-for-votes': 'Open for votes',
  'in-progress': 'In progress',
  released: 'Released',
  'not-going-ahead': 'Not going ahead',
};

export const SORTS = { newest: 'Newest', votes: 'Most votes' } as const;
export type Sort = keyof typeof SORTS;

export const readSort = (value: string | null): Sort =>
  value === 'votes' ? 'votes' : 'newest';

/** The tabs on the list, in order. IV-21 adds "Not going ahead". */
export const TABS = ['open-for-votes', 'in-progress', 'released'] as const;
export type Tab = (typeof TABS)[number];

/** Reads a tab from the page address, which anyone can edit. */
export const readTab = (value: string | null): Tab =>
  TABS.find((tab) => tab === value) ?? 'open-for-votes';
