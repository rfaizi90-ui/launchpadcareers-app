import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { authStore } from "@/lib/auth-store";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { ArrowLeft, Loader2, Linkedin, Globe, CheckCircle2, Send } from "lucide-react";
import { toast } from "sonner";
import { initials } from "@/lib/marketplace";
import { connectionLabel, fetchPublicProfiles, formatFee, safeUrl } from "@/lib/referrals";

export const Route = createFileRoute("/_authenticated/dashboard/referrals/$listingId")({ component: ListingDetail });

function ListingDetail() {
  const { listingId } = Route.useParams();
  const [open, setOpen] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["referrals", "detail", listingId],
    queryFn: async () => {
      const session = await authStore.ready();
      const { data: listing, error } = await supabase.from("referral_listings").select("*").eq("id", listingId).maybeSingle();
      if (error) throw error;
      if (!listing) return null;
      const [profiles, others] = await Promise.all([
        fetchPublicProfiles([listing.user_id]),
        supabase.from("referral_listings").select("id, company_name, fee_amount, currency").eq("user_id", listing.user_id).eq("is_active", true).neq("id", listing.id),
      ]);
      return { listing, profile: profiles.get(listing.user_id) ?? null, others: others.data ?? [], isOwn: session?.user?.id === listing.user_id };
    },
  });

  if (isLoading) return <div className="p-8 text-center"><Loader2 className="size-5 animate-spin inline" /></div>;
  if (!data) return <div className="p-8 text-center text-muted-foreground">This listing isn't available. <Link to="/dashboard/referrals" className="underline">Back to referrals</Link></div>;

  const { listing, profile, others, isOwn } = data;
  const name = profile?.full_name || "Referrer";
  const linkedin = safeUrl(profile?.linkedin_url);
  const website = safeUrl(listing.company_website);

  return (
    <div className="p-4 md:p-8 max-w-4xl mx-auto">
      <Button variant="ghost" size="sm" asChild className="mb-4 -ml-2">
        <Link to="/dashboard/referrals"><ArrowLeft className="size-4" /> All referrals</Link>
      </Button>
      <div className="grid gap-6 md:grid-cols-[1fr_280px]">
        <div className="rounded-2xl border border-border p-6 space-y-5" style={{ background: "var(--gradient-card)" }}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h1 className="text-3xl font-semibold tracking-tight">{listing.company_name}</h1>
              <p className="text-sm text-muted-foreground mt-1">{connectionLabel(listing.connection_type)}</p>
            </div>
            <div className="text-right">
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Referral fee</p>
              <p className="text-2xl font-semibold">{formatFee(listing.fee_amount, listing.currency)}</p>
            </div>
          </div>
          {website && <a href={website} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline"><Globe className="size-4" />{listing.company_website}</a>}
          <p className="whitespace-pre-wrap">{listing.description}</p>
          {listing.eligible_roles.length > 0 && (
            <div>
              <h3 className="text-sm font-medium mb-2">Eligible roles</h3>
              <div className="flex flex-wrap gap-1.5">{listing.eligible_roles.map((r) => <Badge key={r} variant="secondary" className="font-normal">{r}</Badge>)}</div>
            </div>
          )}
          {listing.requirements && (
            <div>
              <h3 className="text-sm font-medium mb-1">Requirements</h3>
              <p className="text-sm text-muted-foreground whitespace-pre-wrap">{listing.requirements}</p>
            </div>
          )}
          <p className="text-xs text-muted-foreground border-t border-border pt-4">Payment is arranged directly with the referrer, off-platform. Referrals are in Beta.</p>
          {isOwn ? (
            <Button variant="outline" asChild><Link to="/dashboard/referrals/edit/$listingId" params={{ listingId: listing.id }}>Edit your listing</Link></Button>
          ) : (
            <Button size="lg" onClick={() => setOpen(true)}><Send className="size-4" /> Contact referrer</Button>
          )}
        </div>

        <aside className="rounded-2xl border border-border p-5 space-y-4 h-fit" style={{ background: "var(--gradient-card)" }}>
          <div className="text-center">
            <Avatar className="size-16 mx-auto mb-2 border border-border">
              <AvatarImage src={profile?.avatar_url ?? undefined} alt="" />
              <AvatarFallback>{initials(name)}</AvatarFallback>
            </Avatar>
            <p className="font-semibold">{name}</p>
            {(profile?.current_position || profile?.company) && <p className="text-xs text-muted-foreground">{[profile?.current_position, profile?.company].filter(Boolean).join(" @ ")}</p>}
            {profile?.created_at && <p className="text-xs text-muted-foreground mt-1">Joined {new Date(profile.created_at).toLocaleDateString(undefined, { month: "short", year: "numeric" })}</p>}
          </div>
          {profile?.bio && <p className="text-sm text-muted-foreground">{profile.bio}</p>}
          {linkedin && <Button variant="outline" size="sm" className="w-full" asChild><a href={linkedin} target="_blank" rel="noopener noreferrer"><Linkedin className="size-4" /> LinkedIn</a></Button>}
          {others.length > 0 && (
            <div className="border-t border-border pt-3">
              <p className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Also refers at</p>
              <ul className="space-y-1">
                {others.map((o) => (
                  <li key={o.id}>
                    <Link to="/dashboard/referrals/$listingId" params={{ listingId: o.id }} className="flex justify-between text-sm hover:text-primary">
                      <span className="truncate">{o.company_name}</span><span className="text-muted-foreground">{formatFee(o.fee_amount, o.currency)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>
      <ContactDialog open={open} onOpenChange={setOpen} listingId={listing.id} referrerId={listing.user_id} company={listing.company_name} />
    </div>
  );
}

function ContactDialog({ open, onOpenChange, listingId, referrerId, company }: { open: boolean; onOpenChange: (v: boolean) => void; listingId: string; referrerId: string; company: string }) {
  const qc = useQueryClient();
  const [f, setF] = useState({ target_job_title: "", job_posting_url: "", message: "", additional_context: "" });
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.target_job_title.trim() || !f.message.trim()) return toast.error("Job title and message are required");
    const session = await authStore.ready();
    if (!session?.user) return toast.error("Please sign in");
    setSaving(true);
    const { error } = await supabase.from("referral_requests").insert({
      listing_id: listingId, referrer_id: referrerId, requester_id: session.user.id,
      target_job_title: f.target_job_title.trim(), job_posting_url: f.job_posting_url.trim() || null,
      message: f.message.trim(), additional_context: f.additional_context.trim() || null,
    });
    setSaving(false);
    if (error) {
      if (error.code === "23505") return toast.error("You've already sent an open request for this role.");
      return toast.error(error.message);
    }
    qc.invalidateQueries({ queryKey: ["referrals", "requests"] });
    setDone(true);
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) setDone(false); }}>
      <DialogContent>
        {done ? (
          <div className="text-center py-6 space-y-3">
            <CheckCircle2 className="size-12 mx-auto text-primary" />
            <DialogTitle>Request sent</DialogTitle>
            <DialogDescription>The referrer will see your request. Track its status in My referrals.</DialogDescription>
            <Button asChild><Link to="/dashboard/referrals/manage" search={{ tab: "outgoing" }}>View my requests</Link></Button>
          </div>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Request a referral at {company}</DialogTitle>
              <DialogDescription>Introduce yourself and the role you're targeting.</DialogDescription>
            </DialogHeader>
            <form onSubmit={submit} className="space-y-4">
              <div className="space-y-1.5"><Label>Target job title *</Label><Input value={f.target_job_title} onChange={(e) => setF({ ...f, target_job_title: e.target.value })} maxLength={150} /></div>
              <div className="space-y-1.5"><Label>Job posting link</Label><Input type="url" value={f.job_posting_url} onChange={(e) => setF({ ...f, job_posting_url: e.target.value })} placeholder="https://" maxLength={500} /></div>
              <div className="space-y-1.5"><Label>Intro message *</Label><Textarea rows={4} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} maxLength={2000} /></div>
              <div className="space-y-1.5"><Label>Additional context</Label><Textarea rows={2} value={f.additional_context} onChange={(e) => setF({ ...f, additional_context: e.target.value })} maxLength={2000} /></div>
              <Button type="submit" disabled={saving} className="w-full">{saving && <Loader2 className="size-4 animate-spin" />}Send request</Button>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
