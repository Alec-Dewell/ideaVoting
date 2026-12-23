import type { CurrentUser, Idea } from '@idea-voting/shared';
import { vi } from 'vitest';

const frontOffice = { id: 'front-office', name: 'Front office' };
const operations = { id: 'operations', name: 'Operations' };

function idea(id: string, extra: Partial<Idea>): Idea {
  return {
    id,
    boardId: frontOffice.id,
    title: `Idea ${id}`,
    publicSummary: null,
    status: 'open-for-votes',
    createdAt: '2026-01-15T10:00:00.000Z',
    releasedAt: null,
    reason: null,
    reach: null,
    valueAreas: [],
    hasVoted: false,
    voteCount: 0,
    commentCount: 0,
    jiraUrl: `https://example.com/browse/${id}`,
    ...extra,
  };
}

/** A small stand-in for the API, for screen tests. Change its data freely. */
export function stubApi() {
  const people: Record<string, CurrentUser> = {
    'sam-staff': {
      id: 'sam-staff',
      displayName: 'Sam Sample',
      role: 'staff',
      boards: [frontOffice],
    },
    'pat-pm': {
      id: 'pat-pm',
      displayName: 'Pat Placeholder',
      role: 'pm',
      boards: [operations, frontOffice],
    },
  };
  const ideas = [
    idea('1', {
      title: 'Bigger text',
      publicSummary: 'Easier to read.',
      voteCount: 1,
      commentCount: 2,
    }),
    idea('2', { title: 'Meeting notes', voteCount: 3 }),
    idea('3', { title: 'Shortcuts', status: 'in-progress' }),
    idea('4', { title: 'Shared folders', boardId: operations.id }),
  ];

  function answer(path: string, userId: string, method: string): Response {
    const user = people[userId];
    const refuse = (status: number) =>
      Response.json({ error: 'No.' }, { status });
    if (!user) return refuse(401);
    if (path === '/api/me') return Response.json(user);
    if (path === '/api/demo-users') return Response.json(Object.values(people));

    const canSee = (id: string) => user.boards.some((board) => board.id === id);
    const boardId = /^\/api\/boards\/(.+)\/ideas$/.exec(path)?.[1];
    if (boardId && canSee(boardId)) {
      return Response.json(ideas.filter((i) => i.boardId === boardId));
    }
    const voting = ideas.find((i) => path === `/api/ideas/${i.id}/vote`);
    if (voting && canSee(voting.boardId)) {
      if (voting.status !== 'open-for-votes') return refuse(409);
      const hasVoted = method === 'PUT';
      if (hasVoted !== voting.hasVoted) voting.voteCount += hasVoted ? 1 : -1;
      voting.hasVoted = hasVoted;
      return Response.json(voting);
    }
    if (path.endsWith('/voters')) {
      if (user.role === 'staff') return refuse(403);
      return Response.json([
        {
          userId: 'terry-staff',
          displayName: 'Terry Test',
          votedAt: '2026-01-15T10:00:00.000Z',
        },
      ]);
    }
    const found = ideas.find((i) => path === `/api/ideas/${i.id}`);
    if (found && canSee(found.boardId)) return Response.json(found);
    return refuse(404);
  }

  const fetchMock = vi.fn<typeof fetch>((path, init) => {
    const userId = new Headers(init?.headers).get('X-Demo-User') ?? '';
    return Promise.resolve(
      answer(path as string, userId, init?.method ?? 'GET'),
    );
  });
  vi.stubGlobal('fetch', fetchMock);
  return { people, ideas, fetchMock };
}
