import type { IdeaStatus } from '@idea-voting/shared';

/**
 * What each Jira status means in the app, for each board. It uses IDs and not
 * names, because boards word their statuses differently and names can change.
 */
export const BOARD_STATUSES: Record<string, Record<string, IdeaStatus>> = {
  'front-office': {
    '12995': 'open-for-votes', // New Idea
    '12999': 'open-for-votes', // Further Info
    '12994': 'open-for-votes', // Ideation
    '13000': 'open-for-votes', // Validated Idea
    '13001': 'in-progress', // Experiment / Testing Solution
    '13129': 'in-progress', // Delivery Queue
    '12997': 'in-progress', // Delivery
    '12998': 'released', // Release / Learn
    '12993': 'released', // Achieved Value
    '13003': 'released', // Didn't achieve value
    '13002': 'not-going-ahead', // Parked Idea
  },
  // Made-up IDs that match the fake Jira.
  operations: {
    '20001': 'open-for-votes',
    '20002': 'in-progress',
    '20003': 'released',
  },
};
