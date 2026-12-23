import type { IdeaStatus } from '@idea-voting/shared';

export const STATUS_NAMES: Record<IdeaStatus, string> = {
  'open-for-votes': 'Open for votes',
  'in-progress': 'In progress',
  released: 'Released',
  'not-going-ahead': 'Not going ahead',
};

/** The steps an idea goes through, in order. */
export const STEPS = ['open-for-votes', 'in-progress', 'released'] as const;

/** The lists on the All ideas page, in order. */
export const TABS = [...STEPS, 'not-going-ahead'] as const;

export const SORTS = { newest: 'Newest', votes: 'Most votes' } as const;
export type Sort = keyof typeof SORTS;

// These read the page address, which anyone can edit.
export const readSort = (value: string | null): Sort =>
  value === 'votes' ? 'votes' : 'newest';
export const readTab = (value: string | null): IdeaStatus =>
  TABS.find((tab) => tab === value) ?? 'open-for-votes';
