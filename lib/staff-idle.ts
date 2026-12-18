// Automatic sign-out of staff after inactivity (plan step 8). Pure helpers,
// unit-tested; the timer lives in components/crm/idle-guard.tsx.

export const IDLE_WARN_MS = 25 * 60 * 1000;
export const IDLE_LOGOUT_MS = 30 * 60 * 1000;

// Shared by every tab, so working in one tab keeps the others signed in.
export const IDLE_STORAGE_KEY = "oresundsvet-staff-last-activity";

export type IdleState = "active" | "warning" | "expired";

export function idleState(lastActivity: number, now: number): IdleState {
  const idle = now - lastActivity;
  if (idle >= IDLE_LOGOUT_MS) return "expired";
  if (idle >= IDLE_WARN_MS) return "warning";
  return "active";
}

// Seconds left before sign-out, never negative.
export function secondsLeft(lastActivity: number, now: number): number {
  return Math.max(0, Math.ceil((lastActivity + IDLE_LOGOUT_MS - now) / 1000));
}

// A stored value we can trust: a finite time that isn't in the future.
export function parseStoredActivity(value: string | null, now: number): number | null {
  if (!value) return null;
  const n = Number(value);
  return Number.isFinite(n) && n > 0 && n <= now ? n : null;
}
