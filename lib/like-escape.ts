// Turns a value into an exact (case-insensitive) pattern for SQL ILIKE:
// "_" and "%" are wildcards and would otherwise match other values, e.g.
// "a_b@x.se" would also match "a1b@x.se".
export function exactLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, (c) => `\\${c}`);
}
