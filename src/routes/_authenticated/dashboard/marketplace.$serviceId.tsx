import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { authStore } from "@/lib/auth-store";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ArrowLeft, Star, Clock, Video, Linkedin, Loader2, Calendar, Check, Sparkles, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { sendTransactionalEmail } from "@/lib/email/send";
import {
  categoryEmoji, categoryLabel, formatPrice, initials, DELIVERY_FORMATS,
  type ServiceWithProvider, type ReviewRow, type ServiceRow,
} from "@/lib/marketplace";

export const Route = createFileRoute("/_authenticated/dashboard/marketplace/$serviceId")({
  component: ServiceDetail,
});

function ServiceDetail() {
  const { serviceId } = Route.useParams();
  const [booking, setBooking] = useState(false);
  const [confirmed, setConfirmed] = useState<{ id: string; calendlyUrl: string | null } | null>(null);

  const { data: service, isLoading } = useQuery({
    queryKey: ["marketplace", "service", serviceId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("services")
        .select("*, providers!inner(*)")
        .eq("id", serviceId)
        .maybeSingle();
      if (error) throw error;
      if (!data) return null;
      const row = data as unknown as ServiceWithProvider;
      const { data: profile } = row.providers?.user_id
        ? await supabase
            .from("profiles")
            .select("id, full_name, username, avatar_url, bio, current_position, company, linkedin_url")
            .eq("id", row.providers.user_id)
            .maybeSingle()
        : { data: null };
      return {
        ...row,
        providers: row.providers ? { ...row.providers, profiles: profile } : null,
      } as ServiceWithProvider;
    },
  });

  const { data: providerServices } = useQuery({
    queryKey: ["marketplace", "provider-services", service?.providers?.id],
    enabled: !!service?.providers?.id,
    queryFn: async () => {
      const { data } = await supabase
        .from("services")
        .select("*")
        .eq("provider_id", service!.providers!.id)
        .eq("status", "published");
      return (data ?? []) as ServiceRow[];
    },
  });

  const { data: reviews } = useQuery({
    queryKey: ["marketplace", "reviews", service?.providers?.id],
    enabled: !!service?.providers?.id,
    queryFn: async () => {
      const { data } = await supabase
        .from("reviews")
        .select("*")
        .eq("provider_id", service!.providers!.id)
        .order("created_at", { ascending: false })
        .limit(20);
      return (data ?? []) as ReviewRow[];
    },
  });

  const handleBook = async () => {
    if (!service) return;
    const calendlyUrl = service.providers?.calendly_url ?? null;
    if (!calendlyUrl) {
      toast.error("This coach hasn't set up scheduling yet. Please check back later.");
      return;
    }
    setBooking(true);
    try {
      const session = await authStore.ready();
      const user = session?.user;
      if (!user) throw new Error("Sign in required");
      // Stripe payment is intentionally disabled for the MVP. We record a
      // pending/comped booking and send the buyer straight to the provider's
      // Calendly link to pick a time.
      const { data, error } = await supabase
        .from("bookings")
        .insert({
          buyer_id: user.id,
          service_id: service.id,
          provider_id: service.providers!.id,
          amount_cents: service.price_cents,
          booking_status: "confirmed",
          payment_status: "comped",
        })
        .select("id")
        .single();
      if (error) throw error;
      setConfirmed({ id: data.id, calendlyUrl });
      // Fire-and-forget confirmation emails to buyer and coach.
      const coachUserId = service.providers?.user_id;
      const coachProfile = service.providers?.profiles;
      const coachName = coachProfile?.full_name || coachProfile?.username || "your coach";
      const buyerName = user.user_metadata?.full_name as string | undefined;
      if (user.email) {
        void sendTransactionalEmail({
          templateName: "booking-confirmation-buyer",
          recipientEmail: user.email,
          idempotencyKey: `booking-buyer-${data.id}`,
          templateData: {
            buyerName,
            serviceTitle: service.title,
            coachName,
            durationMinutes: service.duration_minutes,
            calendlyUrl,
          },
        });
      }
      if (coachUserId) {
        try {
          const { data: coachAuthEmail } = await supabase.rpc("get_user_email" as any, { _user_id: coachUserId });
          // Fallback: read from profiles is not possible (no email column). Skip if RPC missing.
          if (typeof coachAuthEmail === "string" && coachAuthEmail) {
            void sendTransactionalEmail({
              templateName: "booking-confirmation-coach",
              recipientEmail: coachAuthEmail,
              idempotencyKey: `booking-coach-${data.id}`,
              templateData: {
                coachName: coachProfile?.full_name ?? undefined,
                buyerName: buyerName ?? "A new client",
                serviceTitle: service.title,
                durationMinutes: service.duration_minutes,
                amount: `$${Math.round(service.price_cents / 100)}`,
              },
            });
          }
        } catch {
          // RPC not present yet — coach email skipped silently.
        }
      }
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setBooking(false);
    }
  };

  if (isLoading) return <div className="p-8 text-center text-muted-foreground"><Loader2 className="size-5 animate-spin inline" /></div>;
  if (!service) {
    return (
      <div className="p-8 max-w-2xl mx-auto text-center">
        <p className="text-muted-foreground mb-4">This service no longer exists or is unavailable.</p>
        <Button variant="outline" asChild><Link to="/dashboard/marketplace">Back to marketplace</Link></Button>
      </div>
    );
  }

  if (confirmed) return <Confirmation bookingId={confirmed.id} service={service} />;

  const profile = service.providers?.profiles;
  const name = profile?.full_name || profile?.username || "Coach";
  const avgRating = reviews?.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : null;
  const deliveryLabel = DELIVERY_FORMATS.find((d) => d.value === service.delivery_format)?.label || service.delivery_format;

  return (
    <div className="p-4 md:p-8 max-w-5xl mx-auto pb-32 md:pb-8">
      <Button variant="ghost" size="sm" asChild className="mb-4 -ml-2">
        <Link to="/dashboard/marketplace"><ArrowLeft className="size-4" /> Back</Link>
      </Button>

      <div className="grid gap-6 md:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          {/* Provider header */}
          <div className="rounded-2xl border border-border p-6" style={{ background: "var(--gradient-card)" }}>
            <div className="flex items-start gap-4">
              <Avatar className="size-20 border border-border">
                <AvatarImage src={profile?.avatar_url ?? undefined} alt="" />
                <AvatarFallback className="text-xl">{initials(name)}</AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <h1 className="text-2xl font-semibold">{name}</h1>
                {service.providers?.headline && <p className="text-sm text-muted-foreground mt-0.5">{service.providers.headline}</p>}
                {(profile?.current_position || profile?.company) && (
                  <p className="text-sm mt-1">
                    {profile?.current_position}{profile?.current_position && profile?.company ? " @ " : ""}{profile?.company}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-3 mt-2 text-sm text-muted-foreground">
                  {avgRating !== null && (
                    <span className="inline-flex items-center gap-1">
                      <Star className="size-3.5 fill-current text-amber-500" /> {avgRating.toFixed(1)} ({reviews!.length})
                    </span>
                  )}
                  {service.providers?.years_experience != null && <span>{service.providers.years_experience}+ years experience</span>}
                  {profile?.linkedin_url && (
                    <a href={profile.linkedin_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-foreground">
                      <Linkedin className="size-3.5" /> LinkedIn
                    </a>
                  )}
                </div>
              </div>
            </div>
            {profile?.bio && <p className="text-sm leading-relaxed text-foreground/90 mt-4 whitespace-pre-wrap">{profile.bio}</p>}
            {service.providers?.expertise && service.providers.expertise.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-4">
                {service.providers.expertise.map((e) => <Badge key={e} variant="secondary">{e}</Badge>)}
              </div>
            )}
          </div>

          {/* Service details */}
          <div className="rounded-2xl border border-border p-6" style={{ background: "var(--gradient-card)" }}>
            <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
              <span>{categoryEmoji(service.category)}</span>
              <span>{categoryLabel(service.category)}</span>
            </div>
            <h2 className="text-xl font-semibold mb-3">{service.title}</h2>
            {service.description ? (
              <div className="prose prose-sm max-w-none whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">
                {service.description}
              </div>
            ) : service.short_description ? (
              <p className="text-sm text-foreground/90">{service.short_description}</p>
            ) : (
              <p className="text-sm text-muted-foreground italic">No description provided.</p>
            )}
            {service.tags && service.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-4">
                {service.tags.map((t) => <Badge key={t} variant="outline">{t}</Badge>)}
              </div>
            )}
          </div>

          {/* Other services */}
          {providerServices && providerServices.length > 1 && (
            <div className="rounded-2xl border border-border p-6" style={{ background: "var(--gradient-card)" }}>
              <h3 className="font-semibold mb-3">Other services from {name}</h3>
              <div className="space-y-2">
                {providerServices.filter((s) => s.id !== service.id).map((s) => (
                  <Link key={s.id} to="/dashboard/marketplace/$serviceId" params={{ serviceId: s.id }} className="flex items-center justify-between p-3 rounded-lg border border-border hover:border-primary/40 transition">
                    <div className="min-w-0">
                      <p className="font-medium text-sm truncate">{s.title}</p>
                      <p className="text-xs text-muted-foreground">{s.duration_minutes} min · {categoryLabel(s.category)}</p>
                    </div>
                    <span className="font-semibold text-sm shrink-0 ml-3">{formatPrice(s.price_cents)}</span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Reviews */}
          <div className="rounded-2xl border border-border p-6" style={{ background: "var(--gradient-card)" }}>
            <h3 className="font-semibold mb-3">Reviews</h3>
            {!reviews || reviews.length === 0 ? (
              <p className="text-sm text-muted-foreground">No reviews yet — be the first to book.</p>
            ) : (
              <div className="space-y-4">
                {reviews.map((r) => (
                  <div key={r.id} className="border-b border-border last:border-0 pb-4 last:pb-0">
                    <div className="flex items-center gap-1 mb-1">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} className={`size-3.5 ${i < r.rating ? "fill-current text-amber-500" : "text-muted"}`} />
                      ))}
                    </div>
                    {r.review_text && <p className="text-sm">{r.review_text}</p>}
                    <p className="text-xs text-muted-foreground mt-1">{new Date(r.created_at!).toLocaleDateString()}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Booking sidebar */}
        <aside className="hidden md:block">
          <div className="rounded-2xl border border-border p-5 sticky top-6 space-y-4" style={{ background: "var(--gradient-card)" }}>
            <div>
              <p className="text-xs uppercase tracking-wider text-muted-foreground">Price</p>
              <p className="text-3xl font-semibold">{formatPrice(service.price_cents)}</p>
            </div>
            <ul className="text-sm space-y-2 text-foreground/90">
              <li className="flex items-center gap-2"><Clock className="size-4 text-muted-foreground" />{service.duration_minutes} minute session</li>
              <li className="flex items-center gap-2"><Video className="size-4 text-muted-foreground" />Delivered via {deliveryLabel}</li>
              <li className="flex items-center gap-2"><Calendar className="size-4 text-muted-foreground" />Schedule after booking</li>
            </ul>
          <Button className="w-full" size="lg" onClick={handleBook} disabled={booking || !service.providers?.calendly_url}>
              {booking ? <><Loader2 className="size-4 animate-spin" /> Processing…</> : <><Sparkles className="size-4" /> Book session</>}
            </Button>
            {!service.providers?.calendly_url ? (
              <p className="text-[11px] text-amber-600 dark:text-amber-400 text-center">
                This coach hasn't connected scheduling yet.
              </p>
            ) : (
              <p className="text-[11px] text-muted-foreground text-center">
                You'll pick a time on the coach's Calendly after booking.
              </p>
            )}
            <p className="text-[11px] text-amber-600 dark:text-amber-400 text-center">
              Launchpad is in Beta — payment is handled directly with the coach off-platform.
            </p>
          </div>
        </aside>
      </div>

      {/* Mobile sticky bar */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-background border-t border-border p-4 flex items-center gap-3">
        <div className="min-w-0">
          <p className="font-semibold">{formatPrice(service.price_cents)}</p>
          <p className="text-xs text-muted-foreground">{service.duration_minutes} min · pay coach directly</p>
        </div>
        <Button className="flex-1" size="lg" onClick={handleBook} disabled={booking || !service.providers?.calendly_url}>
          {booking ? <Loader2 className="size-4 animate-spin" /> : "Book session"}
        </Button>
      </div>
    </div>
  );
}

function Confirmation({ bookingId, service }: { bookingId: string; service: ServiceWithProvider }) {
  const profile = service.providers?.profiles;
  const calendlyUrl = service.providers?.calendly_url;
  return (
    <div className="p-4 md:p-8 max-w-xl mx-auto">
      <div className="rounded-2xl border border-border p-8 text-center" style={{ background: "var(--gradient-card)" }}>
        <div className="size-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
          <Check className="size-7 text-primary" />
        </div>
        <h1 className="text-2xl font-semibold mb-2">Booking confirmed!</h1>
        <p className="text-muted-foreground mb-2">
          You've booked <strong className="text-foreground">{service.title}</strong> with {profile?.full_name || "your coach"}.
          Pick a time that works for you on their Calendly.
        </p>
        <p className="text-xs text-amber-600 dark:text-amber-400 mb-6">
          Launchpad is in Beta, so payment is handled directly with the coach off-platform. Reach out to them to arrange payment.
        </p>
        <p className="text-xs text-muted-foreground mb-6">Booking ID: {bookingId.slice(0, 8)}</p>
        <div className="flex flex-col sm:flex-row gap-2 justify-center flex-wrap">
          {calendlyUrl && (
            <Button asChild>
              <a href={calendlyUrl} target="_blank" rel="noreferrer">
                <Calendar className="size-4" /> Pick a time on Calendly <ExternalLink className="size-3.5" />
              </a>
            </Button>
          )}
          <Button asChild><Link to="/dashboard/marketplace/sessions">View my sessions</Link></Button>
          <Button variant="outline" asChild><Link to="/dashboard/marketplace">Back to marketplace</Link></Button>
        </div>
      </div>
    </div>
  );
}