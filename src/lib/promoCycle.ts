/**
 * Small helper for "a different one on every page load" choices.
 *
 * The Christmas popup shows one promotional product photo per visit. A plain
 * random pick can repeat the same photo twice in a row, so the component keeps
 * the last index in sessionStorage and advances through the pool instead.
 */
export function nextCycleIndex(length: number, previous: number): number {
  if (!Number.isFinite(length) || length <= 0) return -1
  const size = Math.trunc(length)
  const last = Number.isFinite(previous) ? Math.trunc(previous) : -1
  return ((last % size) + size + 1) % size
}
