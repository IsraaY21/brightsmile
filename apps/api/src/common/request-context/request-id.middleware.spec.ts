import { resolveRequestId } from './request-id.middleware.js';

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

describe('resolveRequestId', () => {
  it('keeps the id that the caller sent', () => {
    expect(resolveRequestId('checkout-42_a')).toBe('checkout-42_a');
  });

  it('makes a new id when the caller sent none', () => {
    expect(resolveRequestId(undefined)).toMatch(UUID);
  });

  it('makes a different id for every request', () => {
    expect(resolveRequestId(undefined)).not.toBe(resolveRequestId(undefined));
  });

  it.each([
    ['is empty', ''],
    ['is longer than 64 characters', 'a'.repeat(65)],
    ['has a space', 'checkout 42'],
    ['has a quote', 'checkout"42'],
  ])('makes a new id when the id of the caller %s', (_name, header) => {
    expect(resolveRequestId(header)).toMatch(UUID);
  });
});
