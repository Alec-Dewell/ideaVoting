import {
  OpenAPIRegistry,
  OpenApiGeneratorV31,
} from '@asteasolutions/zod-to-openapi';
import { healthSchema } from '@idea-voting/shared';

const registry = new OpenAPIRegistry();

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

/** The description of the API that the Swagger page displays. */
export const openApiDocument = new OpenApiGeneratorV31(
  registry.definitions,
).generateDocument({
  openapi: '3.1.0',
  info: { title: 'Idea Voting API', version: '0.1.0' },
});
