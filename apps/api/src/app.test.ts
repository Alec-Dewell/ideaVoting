import { Router } from 'express';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { createApp } from './app.ts';
import { validateBody } from './validate.ts';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('API', () => {
  it('says it is running', async () => {
    const response = await request(createApp()).get('/api/health');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });

  it('describes the health check for the Swagger page', async () => {
    const response = await request(createApp()).get('/api/openapi.json');
    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty(['paths', '/api/health', 'get']);
  });

  it('answers an unknown address with a 404', async () => {
    const response = await request(createApp()).get('/api/nothing-here');
    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: 'Not found.' });
  });

  it('does not reveal the details of an unexpected error', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const routes = Router().get('/broken', () => {
      throw new Error('private detail');
    });
    const response = await request(createApp(routes)).get('/api/broken');
    expect(response.status).toBe(500);
    expect(response.body).toEqual({ error: 'Something went wrong.' });
    expect(log).toHaveBeenCalledOnce();
  });
});

describe('input checks', () => {
  // A route that exists only in this test. Real ones arrive with each feature.
  const routes = Router().post(
    '/example',
    validateBody(z.object({ text: z.string().min(1) })),
    (req, res) => {
      res.json(req.body);
    },
  );
  const app = createApp(routes);

  it('accepts a valid body and drops unexpected fields', async () => {
    const response = await request(app)
      .post('/api/example')
      .send({ text: 'hello', extra: true });
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ text: 'hello' });
  });

  it('refuses a body of the wrong shape and names the field', async () => {
    const response = await request(app).post('/api/example').send({ text: 1 });
    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({
      error: 'The request is not valid.',
      details: [expect.stringContaining('text:')],
    });
  });

  it('refuses a body that is not valid JSON', async () => {
    const response = await request(app)
      .post('/api/example')
      .set('Content-Type', 'application/json')
      .send('{ not json');
    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'The request could not be read.' });
  });
});
