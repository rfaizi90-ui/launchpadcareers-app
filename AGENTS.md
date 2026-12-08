# Project rules

- Premium access is decided only by `isPremium()` (src/lib/premium.server.ts) on the server and `usePremium()` / `usePremiumInfo()` (src/hooks/use-premium.ts) in the browser; both apply the pure rules in src/lib/premium.ts. Why: one rule set, so UI gating and server enforcement never drift.
- Change who counts as premium (roles, subscription statuses) only in src/lib/premium.ts, and cover it in src/test/premium.test.ts. Why: the rule is business-critical and tested there.
- Tests live in src/test/ and run with `bunx vitest run --maxWorkers=2`. Why: files under src/routes/ are treated as routes.
