import {
  currentUserSchema,
  DEMO_USER_HEADER,
  demoUsersSchema,
  ideaSchema,
  ideasSchema,
} from '@idea-voting/shared';
import type { z } from 'zod';

/** The API answered, but with an error. */
export class ApiStatusError extends Error {
  override name = 'ApiStatusError';
  readonly status: number;
  constructor(status: number) {
    super(`The API answered with status ${status}.`);
    this.status = status;
  }
}

/** Calls the API as a made-up person and checks the shape of the answer. */
async function callApi<T>(
  path: string,
  schema: z.ZodType<T>,
  userId: string,
  signal?: AbortSignal,
): Promise<T> {
  const response = await fetch(`/api${path}`, {
    signal: signal ?? null,
    headers: { [DEMO_USER_HEADER]: userId },
  });
  if (!response.ok) throw new ApiStatusError(response.status);
  return schema.parse(await response.json());
}

export const getMe = (userId: string, signal?: AbortSignal) =>
  callApi('/me', currentUserSchema, userId, signal);

export const getDemoUsers = (userId: string, signal?: AbortSignal) =>
  callApi('/demo-users', demoUsersSchema, userId, signal);

export const getIdeas = (
  userId: string,
  boardId: string,
  signal?: AbortSignal,
) =>
  callApi(
    `/boards/${encodeURIComponent(boardId)}/ideas`,
    ideasSchema,
    userId,
    signal,
  );

export const getIdea = (userId: string, id: string, signal?: AbortSignal) =>
  callApi(`/ideas/${encodeURIComponent(id)}`, ideaSchema, userId, signal);
