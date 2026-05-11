import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ArrowLeft, Calendar, Loader2, ExternalLink } from "lucide-react";
import { categoryLabel, formatPrice, initials, type ServiceWithProvider, type BookingRow } from "@/lib/marketplace";

export const Route = createFileRoute("/_authenticated/dashboard/marketplace/sessions")({ component: Sessions });

type BookingWithService = BookingRow & { services: ServiceWithProvider | null };

function Sessions() {
  const { data, isLoading } = useQuery({
    queryKey: ["marketplace", "my-bookings"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return [];
      const { data, error } = await supabase
        .from("bookings")
        .select("*, services(*, providers!inner(*))")
        .eq("buyer_id", user.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      const rows = (data ?? []) as unknown as BookingWithService[];
      const profileIds = Array.from(new Set(rows.map((b) => b.services?.providers?.user_id).filter(Boolean) as string[]));
      const { data: profiles } = profileIds.length
        ? await supabase
            .from("profiles")
            .select("id, full_name, username, avatar_url")
            .in("id", profileIds)
        : { data: [] };
      const profilesById = new Map((profiles ?? []).map((p) => [p.id, p]));
      return rows.map((b) => ({
        ...b,
        services: b.services
          ? {
              ...b.services,
              providers: b.services.providers
                ? { ...b.services.providers, profiles: profilesById.get(b.services.providers.user_id) ?? null }
                : null,
            }
          : null,
      })) as BookingWithService[];
    },
  });

  return (
    <div className="p-4 md:p-8 max-w-4xl mx-auto">
      <Button variant="ghost" size="sm" asChild className="mb-4 -ml-2">
        <Link to="/dashboard/marketplace"><ArrowLeft className="size-4" /> Marketplace</Link>
      </Button>
      <h1 className="text-3xl font-semibold tracking-tight mb-1">My sessions</h1>
      <p className="text-sm text-muted-foreground mb-6">Coaching sessions you've booked.</p>

      {isLoading ? (
        <div className="text-center py-12 text-muted-foreground"><Loader2 className="size-5 animate-spin inline" /></div>
      ) : !data || data.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-12 text-center text-muted-foreground">
          <Calendar className="size-10 mx-auto mb-3 opacity-50" />
          <p className="mb-4">You haven't booked any sessions yet.</p>
          <Button asChild><Link to="/dashboard/marketplace">Browse marketplace</Link></Button>
        </div>
      ) : (
        <div className="grid gap-3">
          {data.map((b) => {
            const profile = b.services?.providers?.profiles;
            const name = profile?.full_name || profile?.username || "Coach";
            return (
              <div key={b.id} className="rounded-2xl border border-border p-5 flex items-start gap-4" style={{ background: "var(--gradient-card)" }}>
                <Avatar className="size-12 border border-border shrink-0">
                  <AvatarImage src={profile?.avatar_url ?? undefined} alt="" />
                  <AvatarFallback>{initials(name)}</AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2 flex-wrap">
                    <div className="min-w-0">
                      <h3 className="font-semibold text-base truncate">{b.services?.title || "Session"}</h3>
                      <p className="text-sm text-muted-foreground truncate">with {name}</p>
                    </div>
                    <Badge variant={b.booking_status === "confirmed" ? "default" : "secondary"} className="capitalize">{b.booking_status}</Badge>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2 text-xs text-muted-foreground">
                    {b.services && <span>{categoryLabel(b.services.category)}</span>}
                    {b.services && <span>{b.services.duration_minutes} min</span>}
                    <span>{formatPrice(b.amount_cents)}</span>
                    <span>Booked {new Date(b.created_at!).toLocaleDateString()}</span>
                  </div>
                  <div className="flex gap-2 mt-3">
                    {b.services?.providers?.calendly_url ? (
                      <Button size="sm" asChild>
                        <a href={b.services.providers.calendly_url} target="_blank" rel="noreferrer">
                          <Calendar className="size-3" /> Schedule on Calendly <ExternalLink className="size-3" />
                        </a>
                      </Button>
                    ) : (
                      <Button size="sm" disabled className="opacity-60">Awaiting scheduling link</Button>
                    )}
                    {b.services && (
                      <Button size="sm" variant="ghost" asChild>
                        <Link to="/dashboard/marketplace/$serviceId" params={{ serviceId: b.services.id }}>View service</Link>
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}