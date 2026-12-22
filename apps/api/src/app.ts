import type { ApiError, Health } from '@idea-voting/shared';
import express, { type ErrorRequestHandler } from 'express';
import swaggerUi from 'swagger-ui-express';
import { openApiDocument } from './openapi.ts';

// Express recognises an error handler by its four parameters.
const handleError: ErrorRequestHandler = (error: unknown, _req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }
  const status =
    error instanceof Error && 'status' in error ? Number(error.status) : 500;
  if (status >= 400 && status < 500) {
    const body: ApiError = { error: 'The request could not be read.' };
    res.status(status).json(body);
    return;
  }
  // Log the detail here, but do not send it to the browser.
  console.error(error);
  const body: ApiError = { error: 'Something went wrong.' };
  res.status(500).json(body);
};

/** Builds the API without starting it, so tests can use it directly. */
export function createApp(routes?: express.Router) {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req, res) => {
    const body: Health = { status: 'ok' };
    res.json(body);
  });

  app.get('/api/openapi.json', (_req, res) => {
    res.json(openApiDocument);
  });
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openApiDocument));

  if (routes) app.use('/api', routes);

  app.use((_req, res) => {
    const body: ApiError = { error: 'Not found.' };
    res.status(404).json(body);
  });
  app.use(handleError);
  return app;
}
