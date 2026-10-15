/**
 * Formatting helpers for display
 */

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

export function formatINR(amount: number): string {
  return inrFormatter.format(amount);
}

export const formatCurrency = formatINR;

export function formatBudgetRange(min?: number | null, max?: number | null): string {
  if (min != null && max != null) {
    return `${formatINR(min)} – ${formatINR(max)}`;
  }
  if (min != null) return `From ${formatINR(min)}`;
  if (max != null) return `Up to ${formatINR(max)}`;
  return 'Not set';
}
