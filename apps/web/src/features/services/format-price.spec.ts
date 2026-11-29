import { formatPrice } from './format-price';

describe('formatPrice', () => {
  it('formats whole euros with two decimals', () => {
    expect(formatPrice(6500)).toBe('€65.00');
  });

  it('keeps the cents', () => {
    expect(formatPrice(1999)).toBe('€19.99');
  });

  it('groups thousands', () => {
    expect(formatPrice(123456)).toBe('€1,234.56');
  });
});
