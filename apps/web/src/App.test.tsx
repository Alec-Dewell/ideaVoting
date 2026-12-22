import type { CurrentUser } from '@idea-voting/shared';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App.tsx';

const boards = [{ id: 'front-office', name: 'Front office' }];
const people: Record<string, CurrentUser> = {
  'sam-staff': {
    id: 'sam-staff',
    displayName: 'Sam Sample',
    role: 'staff',
    boards,
  },
  'pat-pm': {
    id: 'pat-pm',
    displayName: 'Pat Placeholder',
    role: 'pm',
    boards,
  },
};

/** A small stand-in for the API that knows two people. */
const fakeApi = vi.fn<typeof fetch>();
beforeEach(() => {
  localStorage.clear();
  fakeApi.mockReset().mockImplementation((path, init) => {
    const user = people[new Headers(init?.headers).get('X-Demo-User') ?? ''];
    if (!user) {
      const body = { error: 'You are not signed in.' };
      return Promise.resolve(Response.json(body, { status: 401 }));
    }
    return Promise.resolve(
      Response.json(path === '/api/me' ? user : Object.values(people)),
    );
  });
  vi.stubGlobal('fetch', fakeApi);
});

describe('App', () => {
  it('shows who you are, and changes when you switch', async () => {
    render(<App />);
    expect(screen.getByRole('status')).toHaveTextContent('Loading…');
    expect(await screen.findByTestId('current-user')).toHaveTextContent(
      'Sam Sample (Staff)',
    );
    fireEvent.change(screen.getByLabelText('Switch user'), {
      target: { value: 'pat-pm' },
    });
    expect(await screen.findByTestId('current-user')).toHaveTextContent(
      'Pat Placeholder (Product manager)',
    );
  });

  it('remembers who you were', async () => {
    localStorage.setItem('demo-user', 'pat-pm');
    render(<App />);
    expect(await screen.findByTestId('current-user')).toHaveTextContent('Pat');
  });

  it('goes back to a known person if the remembered one has gone', async () => {
    localStorage.setItem('demo-user', 'nobody');
    render(<App />);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The API does not know this user.',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByTestId('current-user')).toHaveTextContent('Sam');
  });

  it('explains a failure and lets the person try again', async () => {
    fakeApi.mockRejectedValueOnce(new Error('offline'));
    render(<App />);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Cannot reach the API.',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByTestId('current-user')).toBeVisible();
  });

  it('treats an unexpected answer as a failure', async () => {
    fakeApi.mockResolvedValueOnce(Response.json({ odd: true }));
    render(<App />);
    expect(await screen.findByRole('alert')).toBeVisible();
  });
});
