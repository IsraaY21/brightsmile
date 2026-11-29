import { z } from 'zod';

export const MAX_PAGE_SIZE = 100;

// Query values arrive as strings, so both fields are coerced. Strict, so a
// misspelt key such as ?pagesize=5 is a 400 instead of being ignored.
export const paginationQuerySchema = z.strictObject({
  // Capped so that the offset stays a number the database can read.
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(20),
});

export type PaginationQuery = z.infer<typeof paginationQuerySchema>;

export interface Page<T> {
  data: T[];
  meta: {
    page: number;
    pageSize: number;
    // The rows on all pages, not only on this one.
    total: number;
  };
}

export function toOffset({ page, pageSize }: PaginationQuery): number {
  return (page - 1) * pageSize;
}

export function toPage<T>(
  data: T[],
  total: number,
  { page, pageSize }: PaginationQuery,
): Page<T> {
  return { data, meta: { page, pageSize, total } };
}
