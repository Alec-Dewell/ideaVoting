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
  refreshResultSchema,
} from '@idea-voting/shared';
import type { z } from 'zod';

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
