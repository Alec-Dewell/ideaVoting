import {
  OpenAPIRegistry,
  OpenApiGeneratorV31,
} from '@asteasolutions/zod-to-openapi';
import {
  currentUserSchema,
  DEMO_USER_HEADER,
  demoUsersSchema,
  errorSchema,
  healthSchema,
  ideaSchema,
  ideasSchema,
  refreshResultSchema,
  votersSchema,
} from '@idea-voting/shared';
import { z } from 'zod';

const registry = new OpenAPIRegistry();

// Adds an Authorize button to the Swagger page.
const demoUser = registry.registerComponent('securitySchemes', 'demoUser', {
  type: 'apiKey',
  in: 'header',
  name: DEMO_USER_HEADER,
  description: 'The ID of a made-up person, such as sam-staff',
});
const signedIn = [{ [demoUser.name]: [] }];

const json = (description: string, schema: z.ZodType) => ({
  description,
  content: { 'application/json': { schema } },
});
const notSignedIn = json('No user, or an unknown one', errorSchema);

registry.registerPath({
  method: 'get',
  path: '/api/health',
  summary: 'Says the API is running',
  responses: {
    200: {
      description: 'The API is running',
      content: { 'application/json': { schema: healthSchema } },
    },
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/me',
  summary: 'The current person, their role and their boards',
  security: signedIn,
  responses: {
    200: json('The current person', currentUserSchema),
    401: notSignedIn,
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/demo-users',
  summary: 'The made-up people you can switch between',
  security: signedIn,
  responses: {
    200: json('The made-up people', demoUsersSchema),
    401: notSignedIn,
  },
});

const notFound = json('Missing, or the person cannot see it', errorSchema);

registry.registerPath({
  method: 'get',
  path: '/api/boards/{boardId}/ideas',
  summary: 'The ideas on a board, newest first',
  security: signedIn,
  request: { params: z.object({ boardId: z.string() }) },
  responses: {
    200: json('The ideas', ideasSchema),
    401: notSignedIn,
    404: notFound,
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/ideas/{ideaId}',
  summary: 'One idea',
  security: signedIn,
  request: { params: z.object({ ideaId: z.string() }) },
  responses: {
    200: json('The idea', ideaSchema),
    401: notSignedIn,
    404: notFound,
  },
});

for (const [method, summary] of [
  ['put', 'Vote for an idea. Voting twice changes nothing'],
  ['delete', 'Remove your vote'],
] as const) {
  registry.registerPath({
    method,
    path: '/api/ideas/{ideaId}/vote',
    summary,
    security: signedIn,
    request: { params: z.object({ ideaId: z.string() }) },
    responses: {
      200: json('The idea with its new total', ideaSchema),
      401: notSignedIn,
      404: notFound,
      409: json('Voting has closed', errorSchema),
    },
  });
}

registry.registerPath({
  method: 'get',
  path: '/api/ideas/{ideaId}/voters',
  summary: 'Who voted for an idea (PMs and admins)',
  security: signedIn,
  request: { params: z.object({ ideaId: z.string() }) },
  responses: {
    200: json('The people who voted', votersSchema),
    401: notSignedIn,
    403: json('Not a PM or an admin', errorSchema),
    404: notFound,
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/refresh',
  summary: 'Copy the latest ideas from Jira now (PMs and admins)',
  security: signedIn,
  responses: {
    200: json('Every board was refreshed', refreshResultSchema),
    401: notSignedIn,
    403: json('Not a PM or an admin', errorSchema),
    503: json('At least one board kept its last good copy', errorSchema),
  },
});

/** The description of the API that the Swagger page displays. */
export const openApiDocument = new OpenApiGeneratorV31(
  registry.definitions,
).generateDocument({
  openapi: '3.1.0',
  info: { title: 'Idea Voting API', version: '0.1.0' },
});
