import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { App } from './App.tsx';

function stubFetch() {
  const fetchMock = vi.fn<typeof fetch>();
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

describe('App', () => {
  it('says it is checking, then that it is connected', async () => {
    stubFetch().mockResolvedValue(Response.json({ status: 'ok' }));
    render(<App />);
    expect(screen.getByRole('status')).toHaveTextContent('Checking the API…');
    expect(await screen.findByText('Connected to the API.')).toBeVisible();
  });

  it('explains a failure and lets the person try again', async () => {
    stubFetch()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(Response.json({ status: 'ok' }));
    render(<App />);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Cannot reach the API.',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('Connected to the API.')).toBeVisible();
  });

  it.each([
    ['an error status', Response.json({ status: 'ok' }, { status: 500 })],
    ['an unexpected answer', Response.json({ status: 'odd' })],
  ])('treats %s as a failure', async (_name, response) => {
    stubFetch().mockResolvedValue(response);
    render(<App />);
    expect(await screen.findByRole('alert')).toBeVisible();
  });
});
