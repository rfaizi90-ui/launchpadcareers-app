import { describe, expect, it } from "vitest";
import { hasPremiumAccess } from "@/lib/premium";

const NOW = Date.parse("2026-12-08T00:00:00Z");
const FUTURE = "2027-01-08T00:00:00Z";
const PAST = "2026-11-08T00:00:00Z";

describe("premium access", () => {
  it("gives an admin premium access without any subscription", () => {
    expect(hasPremiumAccess({ isAdmin: true, sub: null }, NOW)).toBe(true);
  });

  it("gives an admin premium access even when their subscription has lapsed", () => {
    expect(hasPremiumAccess({ isAdmin: true, sub: { status: "canceled", current_period_end: PAST } }, NOW)).toBe(true);
  });

  it("keeps a regular user without a subscription on the free plan", () => {
    expect(hasPremiumAccess({ isAdmin: false, sub: null }, NOW)).toBe(false);
  });

  it("gives a regular user premium during their trial or paid period", () => {
    expect(hasPremiumAccess({ isAdmin: false, sub: { status: "trialing", current_period_end: FUTURE } }, NOW)).toBe(true);
    expect(hasPremiumAccess({ isAdmin: false, sub: { status: "active", current_period_end: FUTURE } }, NOW)).toBe(true);
  });

  it("ends a regular user's premium once a cancelled plan runs out", () => {
    expect(hasPremiumAccess({ isAdmin: false, sub: { status: "canceled", current_period_end: PAST } }, NOW)).toBe(false);
  });
});
