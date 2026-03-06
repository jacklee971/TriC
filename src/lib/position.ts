// Fractional indexing utilities for ordering items

const GAP = 65536; // 2^16, large gap for initial spacing

/**
 * Calculate a position value between two neighbors.
 * If both are null, returns GAP (first item).
 * If prev is null, returns next/2 (insert at start).
 * If next is null, returns prev + GAP (insert at end).
 * Otherwise, returns midpoint.
 */
export function calculatePosition(
  prev: number | null,
  next: number | null,
): number {
  if (prev === null && next === null) return GAP;
  if (prev === null) return (next as number) / 2;
  if (next === null) return prev + GAP;
  return (prev + next) / 2;
}

/**
 * Generate evenly spaced position values for reindexing.
 */
export function reindexPositions(count: number): number[] {
  return Array.from({ length: count }, (_, i) => (i + 1) * GAP);
}
