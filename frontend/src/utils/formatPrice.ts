/**
 * Formats integer paise (minor units) into an Indian Rupee display string.
 */
export function formatPrice(priceMinor: number): string {
  const hasPaise = priceMinor % 100 !== 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: hasPaise ? 2 : 0,
    maximumFractionDigits: hasPaise ? 2 : 0,
  }).format(priceMinor / 100);
}
