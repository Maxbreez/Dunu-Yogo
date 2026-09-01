/**
 * formatCedis(12.5) -> "GH₵12.50". Hand-rolled instead of
 * Intl.NumberFormat since GHS support is inconsistent across ICU builds.
 *
 * Coerces with Number() first — PostgREST sends `numeric` columns back as
 * strings often enough that every caller shouldn't have to remember to
 * convert before handing a value here. A no-op for an already-real number.
 */
export function formatCedis(amount: number): string {
  return `GH₵${Number(amount).toFixed(2)}`;
}
