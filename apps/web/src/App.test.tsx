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
