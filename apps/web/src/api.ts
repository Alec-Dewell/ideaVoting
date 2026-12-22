import { healthSchema, type Health } from '@idea-voting/shared';

/** Asks the API whether it is running. Throws if it is not. */
export async function getHealth(signal?: AbortSignal): Promise<Health> {
  const response = await fetch('/api/health', { signal });
  if (!response.ok) {
    throw new Error(`The API answered with status ${response.status}.`);
  }
  return healthSchema.parse(await response.json());
}
