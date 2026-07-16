// In-memory login throttle. Good enough for a single-instance deployment;
// swap for a shared store (Redis/DB) if this ever runs multi-instance.
const attempts = new Map<string, { count: number; lockedUntil: number }>();

const MAX_ATTEMPTS = 5;
const LOCK_MS = 5 * 60 * 1000;
const WINDOW_MS = 15 * 60 * 1000;

export function isLoginLocked(key: string): boolean {
  const entry = attempts.get(key);
  if (!entry) return false;
  if (entry.lockedUntil && entry.lockedUntil > Date.now()) return true;
  return false;
}

export function recordFailedLogin(key: string) {
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || now - (entry.lockedUntil - LOCK_MS) > WINDOW_MS) {
    attempts.set(key, { count: 1, lockedUntil: 0 });
    return;
  }
  const count = entry.count + 1;
  attempts.set(key, {
    count,
    lockedUntil: count >= MAX_ATTEMPTS ? now + LOCK_MS : 0,
  });
}

export function clearLoginAttempts(key: string) {
  attempts.delete(key);
}
