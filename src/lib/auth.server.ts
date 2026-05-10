import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

/** Validate an access token from the client and return user id + a user-scoped Supabase client (RLS applies). */
export async function getUserFromToken(accessToken: string) {
  const url = process.env.SUPABASE_URL!;
  const anon = process.env.SUPABASE_PUBLISHABLE_KEY!;
  const userClient = createClient<Database>(url, anon, {
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await userClient.auth.getUser(accessToken);
  if (error || !data.user) throw new Error("Unauthorized");
  return { userId: data.user.id, supabase: userClient };
}