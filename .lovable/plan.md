## Plan

1. **Fix the authenticated route guard race**
   - Update `src/routes/_authenticated.tsx` so `setReady(true)` only runs inside `supabase.auth.onAuthStateChange` after a valid session is confirmed.
   - Keep the hard redirect to `/` when the auth listener receives `session = null`.
   - Leave the existing protected-route `beforeLoad` check in place so direct protected-route access remains guarded.

2. **Remove competing sign-out navigation**
   - In `src/components/AppSidebar.tsx`, remove `useNavigate` usage and the `nav({ to: "/" })` call from `signOut()`.
   - In `src/routes/_authenticated/dashboard/settings.tsx`, remove `useNavigate` usage and the `nav({ to: "/" })` call from `signOut()`.
   - Let the auth guard be the single source of truth for redirecting after sign-out.

3. **Verify the relevant signals**
   - Confirm the edited files no longer contain the immediate `setReady(true)` outside the listener.
   - Confirm dashboard/settings sign-out handlers only call `supabase.auth.signOut()` and no longer trigger client-side router navigation.