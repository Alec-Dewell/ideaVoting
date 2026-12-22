import type { ApiError } from '@idea-voting/shared';
import type { RequestHandler } from 'express';
import type { z } from 'zod';

/**
 * Checks a request body against a schema before the route runs.
 * The route then receives a body with a known type and no unexpected fields.
 */
export function validateBody<T>(
  schema: z.ZodType<T>,
): RequestHandler<Record<string, string>, unknown, T> {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const body: ApiError = {
        error: 'The request is not valid.',
        details: result.error.issues.map(
          (issue) => `${issue.path.join('.') || 'body'}: ${issue.message}`,
        ),
      };
      res.status(400).json(body);
      return;
    }
    req.body = result.data;
    next();
  };
}
