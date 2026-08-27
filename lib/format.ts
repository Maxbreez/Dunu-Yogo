/**
 * formatCedis(12.5) -> "GH₵12.50". Hand-rolled instead of
 * Intl.NumberFormat since GHS support is inconsistent across ICU builds.
 */
export function formatCedis(amount: number): string {
  return `GH₵${amount.toFixed(2)}`;
}
