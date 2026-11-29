import { paginationQuerySchema, toOffset, toPage } from './pagination.js';

describe('paginationQuerySchema', () => {
  it('uses page 1 and 20 rows when the query is empty', () => {
    expect(paginationQuerySchema.parse({})).toEqual({ page: 1, pageSize: 20 });
  });

  it('turns the strings of a query into numbers', () => {
    expect(paginationQuerySchema.parse({ page: '2', pageSize: '10' })).toEqual({
      page: 2,
      pageSize: 10,
    });
  });

  it.each([
    ['a page that is not a number', { page: 'abc' }],
    ['a page below 1', { page: '0' }],
    ['a page that is not a whole number', { page: '1.5' }],
    ['a page size below 1', { pageSize: '0' }],
    ['a page size above 100', { pageSize: '101' }],
    ['a key it does not know', { pageSise: '5' }],
  ])('rejects %s', (_name, query) => {
    expect(paginationQuerySchema.safeParse(query).success).toBe(false);
  });
});

describe('toOffset', () => {
  it('skips nothing on the first page', () => {
    expect(toOffset({ page: 1, pageSize: 20 })).toBe(0);
  });

  it('skips the rows of the pages before', () => {
    expect(toOffset({ page: 3, pageSize: 10 })).toBe(20);
  });
});

describe('toPage', () => {
  it('puts the rows next to the page, the page size and the total', () => {
    expect(toPage(['a', 'b'], 5, { page: 2, pageSize: 2 })).toEqual({
      data: ['a', 'b'],
      meta: { page: 2, pageSize: 2, total: 5 },
    });
  });
});
