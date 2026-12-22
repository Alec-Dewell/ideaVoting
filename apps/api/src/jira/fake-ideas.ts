import type { JiraIdea } from './client.ts';

/** What the fake Jira stores, including two things it never gives out. */
export interface StoredIdea extends JiraIdea {
  smallChange: boolean;
  description: string;
}

export const FRONT_OFFICE_STATUS = {
  newIdea: '12995',
  furtherInfo: '12999',
  ideation: '12994',
  validatedIdea: '13000',
  experiment: '13001',
  deliveryQueue: '13129',
  delivery: '12997',
  releaseLearn: '12998',
  achievedValue: '12993',
  didNotAchieveValue: '13003',
  parked: '13002',
} as const;

// A second board with its own IDs, because real boards do not share them.
export const OPERATIONS_STATUS = {
  open: '20001',
  building: '20002',
  live: '20003',
} as const;

const DAY = 24 * 60 * 60 * 1000;

/** Made-up ideas. Dates count back from `now`, so the data never goes stale. */
export function buildFakeIdeas(now: Date): StoredIdea[] {
  const daysAgo = (days: number) => new Date(now.getTime() - days * DAY);

  function idea(
    projectKey: string,
    number: number,
    title: string,
    statusId: string,
    extra: Partial<StoredIdea> = {},
  ): StoredIdea {
    const start = projectKey === 'FRONT' ? 1000 : 2000;
    return {
      issueId: String(start + number),
      key: `${projectKey}-${number}`,
      projectKey,
      title,
      publicSummary: null,
      statusId,
      reason: null,
      createdAt: daysAgo(number * 9),
      releasedAt: null,
      openToVoting: false,
      reach: null,
      valueAreas: [],
      smallChange: true,
      description: 'Private notes that must never leave Jira.',
      ...extra,
    };
  }

  const front = FRONT_OFFICE_STATUS;
  const operations = OPERATIONS_STATUS;

  return [
    idea('FRONT', 1, 'Remember my last search', front.newIdea, {
      publicSummary: 'Open the search page with the filters you used last.',
      openToVoting: true,
      reach: 4,
      valueAreas: ['Productivity Gain', 'Employee Experience'],
    }),
    idea('FRONT', 2, 'Bigger text on the call list', front.furtherInfo, {
      publicSummary: 'Make the call list easier to read on a laptop.',
      openToVoting: true,
      reach: 3,
      valueAreas: ['Employee Experience'],
    }),
    // No public summary, so the app shows the title only.
    idea('FRONT', 3, 'One-click meeting notes', front.ideation, {
      openToVoting: true,
      reach: 5,
      valueAreas: ['Productivity Gain'],
    }),
    idea('FRONT', 4, 'Warn me about duplicate records', front.validatedIdea, {
      publicSummary: 'Show a warning before a second copy is saved.',
      openToVoting: true,
      reach: 4,
      valueAreas: ['Risk Reduction', 'Core Metric Performance'],
    }),
    // A PM has not opened this one to voting yet.
    idea('FRONT', 5, 'Dark mode', front.newIdea, {
      publicSummary: 'A darker colour scheme for evening work.',
      reach: 2,
    }),
    idea('FRONT', 6, 'Keyboard shortcuts', front.experiment, {
      publicSummary: 'Move between records without the mouse.',
      reach: 3,
      valueAreas: ['Productivity Gain'],
    }),
    idea('FRONT', 7, 'Export a list to a spreadsheet', front.deliveryQueue, {
      publicSummary: 'Download any list with one button.',
      reach: 4,
      valueAreas: ['Enabling Scale'],
    }),
    idea('FRONT', 8, 'Reminders for follow-ups', front.delivery, {
      publicSummary: 'Get a nudge when a follow-up is due.',
      reach: 5,
      valueAreas: ['Revenue Generation'],
    }),
    idea('FRONT', 9, 'Quicker log-in', front.releaseLearn, {
      publicSummary: 'Stay signed in for the working day.',
      releasedAt: daysAgo(30),
      reach: 5,
      valueAreas: ['Productivity Gain'],
    }),
    idea('FRONT', 10, 'Shared email templates', front.achievedValue, {
      publicSummary: 'Use templates written by your team.',
      createdAt: daysAgo(400),
      releasedAt: daysAgo(200),
      reach: 3,
      valueAreas: ['Enabling Scale'],
    }),
    // Released more than 12 months ago, so the app no longer shows it.
    idea('FRONT', 11, 'Weekly summary email', front.didNotAchieveValue, {
      publicSummary: 'A round-up of the week every Friday.',
      createdAt: daysAgo(700),
      releasedAt: daysAgo(500),
      reach: 2,
    }),
    idea('FRONT', 12, 'Animated backgrounds', front.parked, {
      publicSummary: 'Moving pictures behind each page.',
      reason: 'It would slow the page down for people on older laptops.',
      openToVoting: true,
      reach: 1,
    }),
    // Parked without a reason.
    idea('FRONT', 15, 'Sound when a message arrives', front.parked, {
      publicSummary: 'Play a sound for each new message.',
      openToVoting: true,
      reach: 2,
      valueAreas: ['Employee Experience'],
    }),
    // A PM turned the flag off, so the app does not show it.
    idea('FRONT', 16, 'Hold music in the app', front.parked, {
      reason: 'This was a test.',
    }),
    // Not small changes, so the app never sees them.
    idea('FRONT', 13, 'Replace the whole system', front.newIdea, {
      smallChange: false,
      openToVoting: true,
    }),
    idea('FRONT', 14, 'Open a new office', front.ideation, {
      smallChange: false,
    }),

    idea('OPS', 1, 'Clearer names for shared folders', operations.open, {
      publicSummary: 'Agree one naming style for shared folders.',
      openToVoting: true,
      reach: 2,
      valueAreas: ['Productivity Gain'],
    }),
    idea('OPS', 2, 'One form for equipment requests', operations.building, {
      publicSummary: 'Replace three forms with one.',
      reach: 3,
      valueAreas: ['Cost Reduction'],
    }),
    idea('OPS', 3, 'Desk booking on your phone', operations.live, {
      publicSummary: 'Book a desk without opening a laptop.',
      releasedAt: daysAgo(60),
      reach: 4,
      valueAreas: ['Employee Experience'],
    }),
  ];
}
