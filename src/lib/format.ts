const wholeDollars = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});
const cents = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** $1,234 for large amounts, $12.34 for small ones. */
export function usd(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  // Avoid "-$0.00" when a saving is a tiny negative from rounding.
  const value = Math.abs(safe) < 0.005 ? 0 : safe;
  return Math.abs(value) >= 100 ? wholeDollars.format(value) : cents.format(value);
}

export function percent(share: number): string {
  return `${Math.round(share * 100)}%`;
}
