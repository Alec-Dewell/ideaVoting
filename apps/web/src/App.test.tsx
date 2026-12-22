import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from './App.tsx';
import { stubApi } from './fake-api.ts';

let api: ReturnType<typeof stubApi>;
beforeEach(() => {
  localStorage.clear();
  api = stubApi();
});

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
    expect(await screen.findByTestId('current-user')).toHaveTextContent(
      'Sam Sample (Staff)',
    );
    fireEvent.change(screen.getByLabelText('Switch user'), {
      target: { value: 'pat-pm' },
    });
    expect(
      await screen.findByText('Pat Placeholder (Product manager)', {
        selector: 'p',
      }),
    ).toBeVisible();
    expect(localStorage.getItem('demo-user')).toBe('pat-pm');
  });

  it('goes back to a known person if the remembered one has gone', async () => {
    open('/', 'nobody');
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The API does not know this user.',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByTestId('current-user')).toHaveTextContent('Sam');
  });

  it('explains a failure and lets the person try again', async () => {
    api.fetchMock.mockRejectedValueOnce(new Error('offline'));
    open();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Cannot reach the API.',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByTestId('current-user')).toBeVisible();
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
    expect(card?.querySelector('p')).toBeNull();
  });

  it('has a tab for each status', async () => {
    open();
    const tabs = await screen.findByRole('navigation', { name: 'Idea status' });
    expect(
      within(tabs).getByRole('link', { name: 'Open for votes (2)' }),
    ).toHaveAttribute('aria-current', 'page');
    fireEvent.click(
      within(tabs).getByRole('link', { name: 'In progress (1)' }),
    );
    expect(await screen.findByText('Shortcuts')).toBeVisible();
    expect(screen.queryByText('Bigger text')).toBeNull();
    fireEvent.click(screen.getByRole('link', { name: 'Released (0)' }));
    expect(
      await screen.findByText('There are no ideas here at the moment.'),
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
  it('adds and removes a vote from the list', async () => {
    open();
    fireEvent.click(
      await screen.findByRole('button', { name: 'Vote: Bigger text' }),
    );
    const remove = await screen.findByRole('button', {
      name: 'Remove vote: Bigger text',
    });
    expect(remove.closest('li')).toHaveTextContent('2 votes');
    fireEvent.click(remove);
    const add = await screen.findByRole('button', {
      name: 'Vote: Bigger text',
    });
    expect(add.closest('li')).toHaveTextContent('1 vote');
  });

  it('sends one request when the button is clicked repeatedly', async () => {
    open();
    const button = await screen.findByRole('button', {
      name: 'Vote: Bigger text',
    });
    api.fetchMock.mockClear();
    fireEvent.click(button);
    fireEvent.click(button);
    fireEvent.click(button);
    await screen.findByRole('button', { name: 'Remove vote: Bigger text' });
    expect(api.fetchMock).toHaveBeenCalledOnce();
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
    expect(await screen.findByText('You voted for this idea.')).toBeVisible();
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
