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

describe('the list of ideas', () => {
  it('shows the front office board first, with totals', async () => {
    open('/', 'pat-pm');
    expect(
      await screen.findByRole('heading', { name: 'Front office ideas' }),
    ).toBeVisible();
    const card = (await screen.findByText('Bigger text')).closest('li');
    expect(card).toHaveTextContent('Easier to read.');
    expect(card).toHaveTextContent('1 vote');
    expect(card).toHaveTextContent('2 comments');
  });

  it('shows only the title when there is no public summary', async () => {
    open();
    const card = (await screen.findByText('Meeting notes')).closest('li');
    expect(card?.querySelector('.summary')).toBeNull();
  });

  it('has a tab for each status', async () => {
    open();
    const tabs = await screen.findByRole('navigation', { name: 'Idea status' });
    expect(
      within(tabs).getByRole('link', { name: 'Open for votes 2' }),
    ).toHaveAttribute('aria-current', 'page');
    fireEvent.click(within(tabs).getByRole('link', { name: 'In progress 1' }));
    expect(await screen.findByText('Shortcuts')).toBeVisible();
    expect(screen.queryByText('Bigger text')).toBeNull();
    fireEvent.click(screen.getByRole('link', { name: 'Released 0' }));
    expect(
      await screen.findByText(
        'Nothing has been released in the last 12 months.',
      ),
    ).toBeVisible();
  });

  it('hides the board switcher from someone with one board', async () => {
    open();
    await screen.findByText('Bigger text');
    expect(screen.queryByLabelText('Board')).toBeNull();
  });

  it('lets someone with several boards switch', async () => {
    open('/', 'pat-pm');
    fireEvent.change(await screen.findByLabelText('Board'), {
      target: { value: 'operations' },
    });
    expect(await screen.findByText('Shared folders')).toBeVisible();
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
});

describe('the idea page', () => {
  it('opens from the list and links to Jira', async () => {
    open();
    fireEvent.click(await screen.findByRole('link', { name: 'Bigger text' }));
    expect(
      await screen.findByRole('link', { name: /See this idea in Jira/ }),
    ).toHaveAttribute('href', 'https://example.com/browse/1');
    fireEvent.click(screen.getByRole('link', { name: 'Back to ideas' }));
    expect(await screen.findByText('Meeting notes')).toBeVisible();
  });

  it('explains when the idea is missing or private', async () => {
    open('/ideas/4');
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'You cannot see this idea, or it is no longer here.',
    );
  });
});

describe('voting', () => {
  const circle = () =>
    screen.findByRole('button', { name: 'Vote: Bigger text' });

  it('adds and removes a vote from the list', async () => {
    open();
    const button = await circle();
    expect(button).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(button);
    await waitFor(() => expect(button).toHaveAttribute('aria-pressed', 'true'));
    expect(button).toHaveTextContent('2Voted');
    expect(screen.getByText('Press to undo')).toBeVisible();
    fireEvent.click(button);
    await waitFor(() =>
      expect(button).toHaveAttribute('aria-pressed', 'false'),
    );
    expect(button).toHaveTextContent('1Vote');
  });

  it('sends one request when the button is clicked repeatedly', async () => {
    open();
    const button = await circle();
    api.fetchMock.mockClear();
    fireEvent.click(button);
    fireEvent.click(button);
    fireEvent.click(button);
    await screen.findByText('Press to undo');
    expect(api.fetchMock).toHaveBeenCalledOnce();
  });

  it('keeps ideas in place while you vote', async () => {
    const other = api.ideas[1];
    if (other) other.voteCount = 1;
    open('/?sort=votes');
    const titles = () =>
      screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent);
    const button = await screen.findByRole('button', {
      name: 'Vote: Meeting notes',
    });
    expect(titles()).toEqual(['Bigger text', 'Meeting notes']);
    fireEvent.click(button);
    await screen.findByText('Press to undo');
    expect(titles()).toEqual(['Bigger text', 'Meeting notes']);
  });

  it('says so when voting closed after the page loaded', async () => {
    open();
    const button = await screen.findByRole('button', {
      name: 'Vote: Bigger text',
    });
    const idea = api.ideas[0];
    if (idea) idea.status = 'in-progress';
    fireEvent.click(button);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Voting on this idea has closed.',
    );
  });

  it('says so when the vote was not saved', async () => {
    open();
    const button = await screen.findByRole('button', {
      name: 'Vote: Bigger text',
    });
    api.fetchMock.mockRejectedValueOnce(new Error('offline'));
    fireEvent.click(button);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Your vote was not saved. Try again.',
    );
  });

  it('shows your vote but no button once voting has closed', async () => {
    const idea = api.ideas[2];
    if (idea) idea.hasVoted = true;
    open('/ideas/3');
    expect(await screen.findByText('You voted')).toBeVisible();
    expect(screen.queryByRole('button', { name: /vote/i })).toBeNull();
  });

  it('sorts by newest or most votes', async () => {
    open();
    const titles = () =>
      screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent);
    const sort = await screen.findByLabelText('Sort by');
    expect(titles()).toEqual(['Bigger text', 'Meeting notes']);
    fireEvent.change(sort, { target: { value: 'votes' } });
    expect(titles()).toEqual(['Meeting notes', 'Bigger text']);
  });

  it('shows voter names to a PM', async () => {
    open('/ideas/1', 'pat-pm');
    expect(await screen.findByText('Terry Test')).toBeVisible();
  });

  it('does not ask for voter names for staff', async () => {
    open('/ideas/1');
    await screen.findByRole('button', { name: 'Vote: Bigger text' });
    expect(screen.queryByText('Who voted')).toBeNull();
    const paths = api.fetchMock.mock.calls.map(([path]) => path);
    expect(paths).not.toContain('/api/ideas/1/voters');
  });
});

describe('the latest release', () => {
  function release(change: object) {
    const idea = api.ideas[2];
    if (idea) {
      Object.assign(idea, {
        status: 'released',
        releasedAt: '2026-02-01T10:00:00.000Z',
        ...change,
      });
    }
  }

  it.each([
    [{ voteCount: 3, hasVoted: true }, 'You and 2 others voted for it.'],
    [{ voteCount: 2, hasVoted: true }, 'You and one other voted for it.'],
    [{ voteCount: 1, hasVoted: true }, 'You voted for it.'],
    [{ voteCount: 1, hasVoted: false }, 'One person voted for it.'],
    [{ voteCount: 3, hasVoted: false }, '3 people voted for it.'],
  ])('with %o says "%s"', async (change, message) => {
    release(change);
    open();
    expect(await screen.findByText(message)).toBeVisible();
    expect(screen.getByRole('link', { name: 'Shortcuts' })).toBeVisible();
  });

  it('is left out when nothing has been released', async () => {
    open();
    await screen.findByText('Bigger text');
    expect(screen.queryByText('Now live')).toBeNull();
  });
});

describe('the details of an idea', () => {
  it('show its progress, value areas and Reach', async () => {
    const idea = api.ideas[2];
    if (idea) {
      idea.reach = 4;
      idea.valueAreas = ['Cost Reduction', 'Enabling Scale'];
    }
    open('/ideas/3');
    const progress = await screen.findByRole('list', { name: 'Progress' });
    expect(within(progress).getByText('In progress')).toHaveAttribute(
      'aria-current',
      'step',
    );
    expect(screen.getByText('4 out of 5')).toBeVisible();
    expect(screen.getByText('Cost Reduction, Enabling Scale')).toBeVisible();
  });
});
