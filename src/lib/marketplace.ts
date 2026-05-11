import type { Database } from "@/integrations/supabase/types";

export const PLATFORM_FEE_PERCENTAGE = 10;

export const CATEGORIES = [
  { value: "interview-prep", label: "Interview Prep", emoji: "🎯" },
  { value: "resume-review", label: "Resume Review", emoji: "📝" },
  { value: "career-coaching", label: "Career Coaching", emoji: "🧭" },
  { value: "linkedin-review", label: "LinkedIn Review", emoji: "💼" },
  { value: "mock-interview", label: "Mock Interview", emoji: "🎤" },
  { value: "portfolio-review", label: "Portfolio Review", emoji: "🎨" },
] as const;

export const DELIVERY_FORMATS = [
  { value: "zoom", label: "Zoom" },
  { value: "google-meet", label: "Google Meet" },
  { value: "phone", label: "Phone call" },
] as const;

export const SERVICE_STATUSES = [
  { value: "draft", label: "Draft" },
  { value: "published", label: "Published" },
  { value: "paused", label: "Paused" },
] as const;

export type ServiceRow = Database["public"]["Tables"]["services"]["Row"];
export type ProviderRow = Database["public"]["Tables"]["providers"]["Row"];
export type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];
export type BookingRow = Database["public"]["Tables"]["bookings"]["Row"];
export type ReviewRow = Database["public"]["Tables"]["reviews"]["Row"];

export type ServiceWithProvider = ServiceRow & {
  providers: (ProviderRow & { profiles: ProfileRow | null }) | null;
};

export function formatPrice(cents: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format((cents || 0) / 100);
}

export function categoryLabel(value: string): string {
  return CATEGORIES.find((c) => c.value === value)?.label || value;
}

export function categoryEmoji(value: string): string {
  return CATEGORIES.find((c) => c.value === value)?.emoji || "✨";
}

export function initials(name: string | null | undefined): string {
  if (!name) return "?";
  return name.trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("") || "?";
}