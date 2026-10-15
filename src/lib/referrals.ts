import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type ListingRow = Database["public"]["Tables"]["referral_listings"]["Row"];
export type RequestRow = Database["public"]["Tables"]["referral_requests"]["Row"];
export type PublicProfile = {
  id: string; full_name: string | null; avatar_url: string | null; company: string | null;
  current_position: string | null; bio: string | null; linkedin_url: string | null; created_at: string | null;
};

export const CONNECTION_TYPES = [
  { value: "current_employee", label: "I currently work there" },
  { value: "former_employee", label: "I used to work there" },
  { value: "other_connection", label: "Other connection" },
] as const;

export const REQUEST_STATUS_LABEL: Record<string, string> = {
  pending: "Pending", accepted: "Accepted", declined: "Declined", completed: "Completed", cancelled: "Cancelled",
};

export function connectionLabel(v: string) {
  return CONNECTION_TYPES.find((c) => c.value === v)?.label ?? v;
}

export function formatFee(amount: number | string, currency = "USD") {
  const n = typeof amount === "string" ? parseFloat(amount) : amount;
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: n % 1 ? 2 : 0 }).format(n || 0);
  } catch {
    return `${n} ${currency}`;
  }
}

export async function fetchPublicProfiles(ids: string[]): Promise<Map<string, PublicProfile>> {
  const unique = Array.from(new Set(ids.filter(Boolean)));
  if (!unique.length) return new Map();
  const { data, error } = await supabase.rpc("get_public_profiles", { _ids: unique });
  if (error) throw error;
  return new Map(((data ?? []) as PublicProfile[]).map((p) => [p.id, p]));
}

export function safeUrl(url: string | null | undefined) {
  if (!url) return null;
  try {
    const u = new URL(url.startsWith("http") ? url : `https://${url}`);
    return u.protocol === "http:" || u.protocol === "https:" ? u.toString() : null;
  } catch {
    return null;
  }
}
