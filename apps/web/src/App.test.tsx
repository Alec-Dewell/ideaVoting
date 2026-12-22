import type { Idea } from '@idea-voting/shared';
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from './App.tsx';
import { stubApi } from './fake-api.ts';

let api: ReturnType<typeof stubApi>;
beforeEach(() => {
  localStorage.clear();
  api = stubApi();
});

const switcher = () => screen.findByLabelText('Viewing as');

function open(address = '/', userId = 'sam-staff') {
  localStorage.setItem('demo-user', userId);
  render(
    <MemoryRouter initialEntries={[address]}>
      <App />
    </MemoryRouter>,
  );
}

describe('the user switcher', () => {
  it('shows who you are, and changes when you switch', async () => {
    open();
    expect(screen.getByRole('status')).toHaveTextContent('Loading…');
    expect(await switcher()).toHaveDisplayValue('Sam Sample (Staff)');
    fireEvent.change(await switcher(), {
      target: { value: 'pat-pm' },
    });
    expect(await screen.findByLabelText('Board')).toBeVisible();
    expect(await switcher()).toHaveDisplayValue(
      'Pat Placeholder (Product manager)',
    );
    expect(localStorage.getItem('demo-user')).toBe('pat-pm');
  });

  it('goes back to a known person if the remembered one has gone', async () => {
    open('/', 'nobody');
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The API does not know this user.',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await switcher()).toHaveDisplayValue('Sam Sample (Staff)');
  });

  it('explains a failure and lets the person try again', async () => {
    api.fetchMock.mockRejectedValueOnce(new Error('offline'));
    open();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Cannot reach the API.',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await switcher()).toBeVisible();
  });

  it('treats an unexpected answer as a failure', async () => {
    api.fetchMock.mockResolvedValueOnce(Response.json({ odd: true }));
    open();
    expect(await screen.findByRole('alert')).toBeVisible();
  });
});

const ALL_IDEAS = '/boards/front-office/ideas';
const menu = () => screen.findByRole('navigation', { name: 'Main' });
const cardTitles = () =>
  screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent);
const cardFor = async (title: string) =>
  (await screen.findByRole('link', { name: title })).closest('li');
const panel = (name: string) => screen.findByRole('dialog', { name });

/** Changes an idea before the page opens. */
function change(id: string, values: Partial<Idea>) {
  const idea = api.ideas.find((i) => i.id === id);
  if (!idea) throw new Error(`No idea ${id}`);
  Object.assign(idea, values);
}

describe('moving around', () => {
  it('has a menu that marks the page you are on', async () => {
    open();
    const link = within(await menu()).getByRole('link', { name: 'For you' });
    expect(link).toHaveAttribute('aria-current', 'page');
    fireEvent.click(
      within(await menu()).getByRole('link', { name: 'Your activity' }),
    );
    const heading = await screen.findByRole('heading', { level: 1 });
    expect(heading).toHaveTextContent('Your activity');
    expect(heading).toHaveFocus();
    expect(document.title).toBe('Your activity - Idea Voting');
  });

  it('hides the board switcher from someone with one board', async () => {
    open();
    await menu();
    expect(screen.queryByLabelText('Board')).toBeNull();
  });

  it('starts on the front office, and stays on the page when you switch board', async () => {
    open('/', 'pat-pm');
    expect(await screen.findByLabelText('Board')).toHaveValue('front-office');
    fireEvent.click(
      within(await menu()).getByRole('link', { name: 'All ideas' }),
    );
    fireEvent.change(screen.getByLabelText('Board'), {
      target: { value: 'operations' },
    });
    expect(await cardFor('Shared folders')).toBeVisible();
    expect(screen.queryByText('Bigger text')).toBeNull();
  });

  it('explains when someone has no boards', async () => {
    const sam = api.people['sam-staff'];
    if (sam) sam.boards = [];
    open();
    expect(
      await screen.findByText('You do not have access to any boards yet.'),
    ).toBeVisible();
  });

  it('explains when someone opens a board they cannot see', async () => {
    open('/boards/operations');
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'You cannot see this board, or it does not exist.',
    );
  });

  it('checks for new ideas when you change page', async () => {
    open();
    await menu();
    change('2', { title: 'Meeting notes, renamed' });
    fireEvent.click(
      within(await menu()).getByRole('link', { name: 'All ideas' }),
    );
    expect(await cardFor('Meeting notes, renamed')).toBeVisible();
  });
});

describe('for you', () => {
  /** The card on top, and not the next one underneath. */
  const top = async () => {
    await screen.findByRole('heading', { name: 'Would this help you?' });
    const card = document.querySelector<HTMLElement>('.deck-card:not(.under)');
    if (!card) throw new Error('There is no card.');
    return within(card);
  };
  const press = async (name: string) =>
    fireEvent.click((await top()).getByRole('button', { name }));
  const title = async () =>
    (await top()).getByRole('heading', { level: 2 }).textContent;

  function swipe(distance: number) {
    const card = document.querySelector('.swipeable');
    if (!card) throw new Error('There is no card to swipe.');
    const at = (clientX: number) => ({ clientX, isPrimary: true, button: 0 });
    fireEvent.pointerDown(card, at(200));
    fireEvent.pointerMove(card, at(200 + distance));
    fireEvent.pointerUp(card, at(200 + distance));
  }

  it('shows the total only after you vote', async () => {
    open();
    expect(await title()).toBe('Bigger text');
    expect((await top()).queryByText('1')).toBeNull();
    await press('Yes, I want this');
    await waitFor(async () =>
      expect(
        (await top()).getByText('You and one other person want'),
      ).toBeVisible(),
    );
    expect((await top()).getByText('2')).toBeVisible();
    expect(await title()).toBe('Bigger text');
    expect(api.ideas[0]?.hasVoted).toBe(true);
  });

  it('moves on after a vote, until there are none left', async () => {
    open();
    await press('Yes, I want this');
    await waitFor(() => press('Next idea'));
    await waitFor(async () => expect(await title()).toBe('Meeting notes'));
    await press('Yes, I want this');
    await waitFor(() => press('Finish'));
    await waitFor(async () =>
      expect(await title()).toBe('That is every idea for now'),
    );
  });

  it('takes a vote back', async () => {
    open();
    await press('Yes, I want this');
    await waitFor(() => press('Undo vote'));
    await waitFor(async () =>
      expect(
        (await top()).getByRole('button', { name: 'Yes, I want this' }),
      ).toBeVisible(),
    );
    expect(await title()).toBe('Bigger text');
    expect(api.ideas[0]).toMatchObject({ hasVoted: false, voteCount: 1 });
  });

  it('votes on a swipe to the right', async () => {
    open();
    await top();
    swipe(150);
    await waitFor(() => expect(api.ideas[0]?.hasVoted).toBe(true));
    await waitFor(async () =>
      expect(
        (await top()).getByRole('button', { name: 'Undo vote' }),
      ).toBeVisible(),
    );
  });

  it('skips on a swipe to the left, without voting', async () => {
    open();
    await top();
    swipe(-150);
    await waitFor(async () => expect(await title()).toBe('Meeting notes'));
    expect(api.ideas[0]?.hasVoted).toBe(false);
  });

  it('ignores a short swipe', async () => {
    open();
    await top();
    api.fetchMock.mockClear();
    swipe(60);
    swipe(-60);
    expect(await title()).toBe('Bigger text');
    expect(api.fetchMock).not.toHaveBeenCalled();
  });

  it('brings back skipped ideas, one or all', async () => {
    open();
    await press('Skip');
    await waitFor(async () => expect(await title()).toBe('Meeting notes'));
    await press('Bring back the last one');
    expect(await title()).toBe('Bigger text');
    await press('Skip');
    await waitFor(async () => expect(await title()).toBe('Meeting notes'));
    await press('Skip');
    await waitFor(async () =>
      expect(await title()).toBe('That is every idea for now'),
    );
    await press('See the ones you skipped');
    expect(await title()).toBe('Bigger text');
  });

  it('keeps the card when the vote was not saved', async () => {
    open();
    await top();
    api.fetchMock.mockRejectedValueOnce(new Error('offline'));
    swipe(150);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Your vote was not saved. Try again.',
    );
    expect(await title()).toBe('Bigger text');
  });

  it('shows ideas you voted for that are being built', async () => {
    change('3', { hasVoted: true });
    open();
    expect(await cardFor('Shortcuts')).toHaveTextContent('You voted for this');
  });
});

describe('all ideas', () => {
  it('shows what each idea is, with its total', async () => {
    open(ALL_IDEAS);
    const card = await cardFor('Bigger text');
    expect(card).toHaveTextContent('Easier to read.');
    expect(card).toHaveTextContent('1 vote');
    expect(card).toHaveTextContent('2 comments');
    const other = await cardFor('Meeting notes');
    expect(other?.querySelector('.summary')).toBeNull();
  });

  it('has a list for each status', async () => {
    open(ALL_IDEAS);
    const tabs = await screen.findByRole('navigation', { name: 'Idea status' });
    expect(
      within(tabs).getByRole('link', { name: 'Open for votes 2' }),
    ).toHaveAttribute('aria-current', 'true');
    fireEvent.click(within(tabs).getByRole('link', { name: 'In progress 1' }));
    expect(await cardFor('Shortcuts')).toBeVisible();
    expect(screen.queryByText('Bigger text')).toBeNull();
    fireEvent.click(within(tabs).getByRole('link', { name: 'Released 0' }));
    expect(
      screen.getByText('Nothing has been released here in the last 12 months.'),
    ).toBeVisible();
  });

  it('shows the ideas for one value area, in words staff use', async () => {
    change('1', { valueAreas: ['Productivity Gain'] });
    change('3', { valueAreas: ['Productivity Gain'] });
    open(ALL_IDEAS);
    const link = await within(await menu()).findByRole('link', {
      name: 'Save time',
    });
    fireEvent.click(link);
    expect(link).toHaveAttribute('aria-current', 'true');
    expect(cardTitles()).toEqual(['Bigger text']);
    fireEvent.click(screen.getByRole('link', { name: 'In progress 1' }));
    expect(cardTitles()).toEqual(['Shortcuts']);
    fireEvent.click(
      within(await menu()).getByRole('link', { name: 'Everything' }),
    );
    expect(cardTitles()).toEqual(['Shortcuts']);
  });

  it('sorts by newest or most votes', async () => {
    open(ALL_IDEAS);
    const sort = await screen.findByLabelText('Sort by');
    expect(cardTitles()).toEqual(['Bigger text', 'Meeting notes']);
    fireEvent.change(sort, { target: { value: 'votes' } });
    expect(cardTitles()).toEqual(['Meeting notes', 'Bigger text']);
  });

  it('keeps ideas in place while you vote', async () => {
    change('2', { voteCount: 1 });
    open(`${ALL_IDEAS}?sort=votes`);
    const button = await screen.findByRole('button', {
      name: 'Vote: Meeting notes',
    });
    fireEvent.click(button);
    await waitFor(() => expect(button).toHaveAttribute('aria-pressed', 'true'));
    expect(cardTitles()).toEqual(['Bigger text', 'Meeting notes']);
  });
});

describe('ideas that are not going ahead', () => {
  const parked = `${ALL_IDEAS}?status=not-going-ahead`;

  it('show the reason and the final total, and cannot be voted on', async () => {
    change('3', {
      status: 'not-going-ahead',
      reason: 'It costs too much.',
      voteCount: 4,
    });
    open(parked);
    const card = await cardFor('Shortcuts');
    expect(card).toHaveTextContent('It costs too much.');
    expect(card).toHaveTextContent('4 votes');
    expect(screen.queryByRole('button', { name: /^Vote:/ })).toBeNull();
    fireEvent.click(screen.getByRole('link', { name: 'Shortcuts' }));
    const opened = await panel('Shortcuts');
    expect(opened).toHaveTextContent('It costs too much.');
    expect(opened).toHaveTextContent('Voting has closed.');
  });

  it('say so when there is no reason yet', async () => {
    change('3', { status: 'not-going-ahead' });
    open(parked);
    expect(await cardFor('Shortcuts')).toHaveTextContent('No reason given yet');
  });
});

describe('search', () => {
  const type = async (value: string) =>
    fireEvent.change(await screen.findByLabelText('Search every idea'), {
      target: { value },
    });

  it('looks in every status, in titles and summaries', async () => {
    change('3', { status: 'not-going-ahead', title: 'Text shortcuts' });
    open(ALL_IDEAS);
    await type('TEXT');
    expect(cardTitles()).toEqual(['Bigger text', 'Text shortcuts']);
    expect(screen.getByText('2 found')).toBeInTheDocument();
    await type('read easier');
    expect(cardTitles()).toEqual(['Bigger text']);
  });

  it('says when nothing matches, and goes back to your list', async () => {
    open(`${ALL_IDEAS}?status=in-progress`);
    await type('zebra');
    expect(screen.getByText('No ideas match “zebra”.')).toBeVisible();
    await type('');
    expect(cardTitles()).toEqual(['Shortcuts']);
  });
});

describe('an open idea', () => {
  it('opens beside the list, and closing it keeps the list as it was', async () => {
    open(`${ALL_IDEAS}?sort=votes`);
    fireEvent.click(await screen.findByRole('link', { name: 'Bigger text' }));
    const opened = await panel('Bigger text');
    expect(document.title).toBe('Bigger text - Idea Voting');
    expect(
      within(opened).getByRole('link', { name: /See this idea in Jira/ }),
    ).toHaveAttribute('href', 'https://example.com/browse/1');
    fireEvent.click(within(opened).getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(screen.getByLabelText('Sort by')).toHaveValue('votes');
    expect(document.title).toBe('All ideas - Idea Voting');
  });

  it('can be opened from a link that someone shared', async () => {
    open('/ideas/3');
    const opened = await panel('Shortcuts');
    fireEvent.click(within(opened).getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(cardTitles()).toEqual(['Shortcuts']);
  });

  it('explains when the idea is missing or private', async () => {
    open('/ideas/4');
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'You cannot see this idea, or it is no longer here.',
    );
  });

  it('shows its progress, and Reach in words', async () => {
    change('3', { reach: 4, valueAreas: ['Cost Reduction', 'Enabling Scale'] });
    open('/ideas/3');
    const opened = within(await panel('Shortcuts'));
    const progress = opened.getByRole('list', { name: 'Progress' });
    expect(within(progress).getByText('In progress')).toHaveAttribute(
      'aria-current',
      'step',
    );
    expect(opened.getByText('Most teams')).toBeVisible();
    expect(opened.getByText('Cut costs, Help us grow')).toBeVisible();
  });

  it('shows your vote but no button once voting has closed', async () => {
    change('3', { hasVoted: true });
    open('/ideas/3');
    const opened = within(await panel('Shortcuts'));
    expect(opened.getByText('You voted for this.')).toBeVisible();
    expect(opened.queryByRole('button', { name: /vote/i })).toBeNull();
  });

  it('shows voter names to a PM', async () => {
    open('/ideas/1', 'pat-pm');
    expect(await screen.findByText('Terry Test')).toBeVisible();
  });

  it('does not ask for voter names for staff', async () => {
    open('/ideas/1');
    await panel('Bigger text');
    expect(screen.queryByText('Who voted')).toBeNull();
    const paths = api.fetchMock.mock.calls.map(([path]) => path);
    expect(paths).not.toContain('/api/ideas/1/voters');
  });
});

describe('the vote circle', () => {
  const circle = () =>
    screen.findByRole('button', { name: 'Vote: Bigger text' });

  it('adds and removes a vote', async () => {
    open(ALL_IDEAS);
    const button = await circle();
    expect(button).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(button);
    await waitFor(() => expect(button).toHaveAttribute('aria-pressed', 'true'));
    expect(button).toHaveTextContent('2Voted');
    expect(screen.getByText('Vote counted')).toBeInTheDocument();
    fireEvent.click(button);
    await waitFor(() =>
      expect(button).toHaveAttribute('aria-pressed', 'false'),
    );
    expect(button).toHaveTextContent('1Vote');
  });

  it('sends one request when the button is clicked repeatedly', async () => {
    open(ALL_IDEAS);
    const button = await circle();
    api.fetchMock.mockClear();
    fireEvent.click(button);
    fireEvent.click(button);
    fireEvent.click(button);
    await screen.findByText('Vote counted');
    expect(api.fetchMock).toHaveBeenCalledOnce();
  });

  it('says so when voting closed after the page loaded', async () => {
    open(ALL_IDEAS);
    const button = await circle();
    change('1', { status: 'in-progress' });
    fireEvent.click(button);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Voting on this idea has closed.',
    );
  });

  it('says so when the vote was not saved', async () => {
    open(ALL_IDEAS);
    const button = await circle();
    api.fetchMock.mockRejectedValueOnce(new Error('offline'));
    fireEvent.click(button);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Your vote was not saved. Try again.',
    );
  });
});

describe('your activity', () => {
  it('shows what happened to the ideas you voted for', async () => {
    change('1', { hasVoted: true });
    change('3', { hasVoted: true });
    open('/boards/front-office/activity');
    const list = await screen.findByRole('list', {
      name: 'Ideas you voted for',
    });
    expect(
      screen.getByText('You voted for 2 ideas. 1 in progress and 0 released.'),
    ).toBeVisible();
    const rows = within(list)
      .getAllByRole('listitem')
      .map((row) => row.textContent);
    expect(rows).toEqual(['ShortcutsIn progress', 'Bigger textOpen for votes']);
  });

  it('invites someone who has not voted to start', async () => {
    open('/boards/front-office/activity');
    expect(
      await screen.findByRole('link', { name: 'Find an idea you want' }),
    ).toHaveAttribute('href', '/boards/front-office');
  });
});
