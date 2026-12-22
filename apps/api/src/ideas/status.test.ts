import { describe, expect, it } from 'vitest';
import { FRONT_OFFICE_STATUS as JIRA } from '../jira/fake-ideas.ts';
import { visibleStatus } from './status.ts';

const now = new Date('2026-06-15T12:00:00Z');
const idea = {
  boardId: 'front-office',
  statusId: JIRA.newIdea as string,
  openToVoting: true,
  releasedAt: null as Date | null,
};

describe('visibleStatus', () => {
  it.each([
    [JIRA.newIdea, 'open-for-votes'],
    [JIRA.furtherInfo, 'open-for-votes'],
    [JIRA.ideation, 'open-for-votes'],
    [JIRA.validatedIdea, 'open-for-votes'],
    [JIRA.experiment, 'in-progress'],
    [JIRA.deliveryQueue, 'in-progress'],
    [JIRA.delivery, 'in-progress'],
    [JIRA.releaseLearn, 'released'],
    [JIRA.achievedValue, 'released'],
    [JIRA.didNotAchieveValue, 'released'],
    [JIRA.parked, 'not-going-ahead'],
    ['99999', null],
  ])('turns Jira status %s into %s', (statusId, expected) => {
    expect(visibleStatus({ ...idea, statusId }, now)).toBe(expected);
  });

  it('hides an idea at a voting stage until its flag is on', () => {
    expect(visibleStatus({ ...idea, openToVoting: false }, now)).toBeNull();
  });

  it('hides a parked idea when a PM turns its flag off', () => {
    const parked = { ...idea, statusId: JIRA.parked, openToVoting: false };
    expect(visibleStatus(parked, now)).toBeNull();
  });

  it('does not use the flag once an idea has moved on', () => {
    const moved = { ...idea, statusId: JIRA.delivery, openToVoting: false };
    expect(visibleStatus(moved, now)).toBe('in-progress');
  });

  it.each([
    ['just under 12 months ago', '2025-06-15T12:00:01Z', 'released'],
    ['exactly 12 months ago', '2025-06-15T12:00:00Z', null],
    ['just over 12 months ago', '2025-06-15T11:59:59Z', null],
  ])('handles an idea released %s', (_name, date, expected) => {
    const released = {
      ...idea,
      statusId: JIRA.releaseLearn,
      releasedAt: new Date(date),
    };
    expect(visibleStatus(released, now)).toBe(expected);
  });

  it('keeps showing a released idea that has no released date yet', () => {
    const released = { ...idea, statusId: JIRA.releaseLearn };
    expect(visibleStatus(released, now)).toBe('released');
  });

  it('hides ideas on a board with no settings', () => {
    expect(visibleStatus({ ...idea, boardId: 'new-board' }, now)).toBeNull();
  });
});
