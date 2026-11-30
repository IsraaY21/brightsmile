import createClient from 'openapi-fetch';
import type { components, paths } from './schema';

export type Service = components['schemas']['Service'];
export type ErrorResponse = components['schemas']['ErrorResponse'];

// With an empty base URL the client calls paths on the origin of the page,
// which is what code in the browser needs.
export function createApiClient(baseUrl = '') {
  return createClient<paths>({ baseUrl });
}
