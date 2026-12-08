/**
 * Client-safe premium rules shared by the browser hook (use-premium.ts) and
 * the server helper (premium.server.ts), so both always agree.
 */
export type SubRow = { status: string | null; current_period_end: string | null };

/** True when a `subscriptions` row still grants access. */
export function isEntitled(sub: SubRow | null | undefined, now: number = Date.now()): boolean {
  if (!sub?.status) return false;
  const end = sub.current_period_end ? new Date(sub.current_period_end).getTime() : null;
  const notExpired = end === null || end > now;
  if ((sub.status === "active" || sub.status === "trialing" || sub.status === "past_due") && notExpired) return true;
  if (sub.status === "canceled" && end !== null && end > now) return true;
  return false;
}

/** Premium access = admin role, or an entitled subscription. */
export function hasPremiumAccess(
  input: { isAdmin: boolean; sub: SubRow | null | undefined },
  now: number = Date.now(),
): boolean {
  return input.isAdmin || isEntitled(input.sub, now);
}
