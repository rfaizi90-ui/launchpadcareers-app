import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ArrowLeft, Calendar, Loader2, ExternalLink, Star, CheckCircle2 } from "lucide-react";
import { categoryLabel, formatPrice, initials, type ServiceWithProvider, type BookingRow } from "@/lib/marketplace";
import { ReviewModal } from "@/components/marketplace/ReviewModal";
import { sendTransactionalEmail } from "@/lib/email/send";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/dashboard/marketplace/sessions")({ component: Sessions });

type BookingWithService = BookingRow & { services: ServiceWithProvider | null; reviewRating?: number | null };

function Sessions() {
  const qc = useQueryClient();
  const [reviewFor, setReviewFor] = useState<BookingWithService | null>(null);
  const [marking, setMarking] = useState<string | null>(null);
  const { data, isLoading } = useQuery({
    queryKey: ["marketplace", "my-bookings"],
    queryFn: async () => {
      const { data: { session } } = await supabase.auth.getSession();
      const user = session?.user;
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
      const bookingIds = rows.map((b) => b.id);
      const { data: reviews } = bookingIds.length
        ? await supabase.from("reviews").select("booking_id, rating").in("booking_id", bookingIds)
        : { data: [] };
      const ratingByBooking = new Map((reviews ?? []).map((r) => [r.booking_id, r.rating]));
      return rows.map((b) => ({
        ...b,
        reviewRating: ratingByBooking.get(b.id) ?? null,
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

  const markComplete = async (b: BookingWithService) => {
    setMarking(b.id);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const user = session?.user;
      const { error } = await supabase.from("bookings").update({ booking_status: "completed" }).eq("id", b.id);
      if (error) throw error;
      toast.success("Session marked complete");
      const profile = b.services?.providers?.profiles;
      const coachName = profile?.full_name || profile?.username || "your coach";
      if (user?.email && !b.review_email_sent_at) {
        sendTransactionalEmail({
          templateName: "review-request",
          recipientEmail: user.email,
          idempotencyKey: `review-request-${b.id}`,
          templateData: {
            buyerName: user.user_metadata?.full_name,
            coachName,
            serviceTitle: b.services?.title,
          },
        });
        await supabase.from("bookings").update({ review_email_sent_at: new Date().toISOString() }).eq("id", b.id);
      }
      qc.invalidateQueries({ queryKey: ["marketplace", "my-bookings"] });
      setReviewFor(b);
    } catch (e: any) {
      toast.error(e.message || "Couldn't mark complete");
    } finally {
      setMarking(null);
    }
  };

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
                    {b.booking_status !== "completed" && b.reviewRating == null && (
                      <Button size="sm" variant="outline" onClick={() => markComplete(b)} disabled={marking === b.id}>
                        {marking === b.id ? <Loader2 className="size-3 animate-spin" /> : <CheckCircle2 className="size-3" />} Mark complete
                      </Button>
                    )}
                    {b.reviewRating != null ? (
                      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground px-2">
                        Your review: {Array.from({ length: b.reviewRating }).map((_, i) => (
                          <Star key={i} className="size-3 fill-primary text-primary" />
                        ))}
                      </span>
                    ) : (b.booking_status === "completed") && (
                      <Button size="sm" variant="outline" onClick={() => setReviewFor(b)}>
                        <Star className="size-3" /> Leave a review
                      </Button>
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
      {reviewFor && reviewFor.services?.providers && (
        <ReviewModal
          open={!!reviewFor}
          onOpenChange={(o) => !o && setReviewFor(null)}
          bookingId={reviewFor.id}
          providerId={reviewFor.services.providers.id}
          coachName={reviewFor.services.providers.profiles?.full_name || reviewFor.services.providers.profiles?.username || undefined}
          onSubmitted={() => qc.invalidateQueries({ queryKey: ["marketplace", "my-bookings"] })}
        />
      )}
    </div>
  );
}