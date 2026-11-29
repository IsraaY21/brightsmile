const euros = new Intl.NumberFormat('en', {
  style: 'currency',
  currency: 'EUR',
});

export function formatPrice(cents: number): string {
  return euros.format(cents / 100);
}
