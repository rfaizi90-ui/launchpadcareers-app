import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { authStore } from "@/lib/auth-store";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { ArrowLeft, Plus, Pencil, Trash2, ExternalLink, Linkedin, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { fetchPublicProfiles, formatFee, REQUEST_STATUS_LABEL, safeUrl, type ListingRow, type PublicProfile, type RequestRow } from "@/lib/referrals";

type Tab = "listings" | "incoming" | "outgoing";

export const Route = createFileRoute("/_authenticated/dashboard/referrals/manage")({
  validateSearch: (s: Record<string, unknown>): { tab?: Tab } => ({
    tab: s.tab === "incoming" || s.tab === "outgoing" || s.tab === "listings" ? s.tab : undefined,
  }),
  component: Manage,
});

type Req = RequestRow & { listing: Pick<ListingRow, "company_name"> | null; other: PublicProfile | null };

function useData() {
  return useQuery({
    queryKey: ["referrals", "requests", "manage"],
    queryFn: async () => {
      const session = await authStore.ready();
      const uid = session?.user?.id;
      if (!uid) return { uid: "", listings: [] as ListingRow[], incoming: [] as Req[], outgoing: [] as Req[] };
      const [{ data: listings }, { data: reqs }] = await Promise.all([
        supabase.from("referral_listings").select("*").eq("user_id", uid).order("created_at", { ascending: false }),
        supabase.from("referral_requests").select("*, listing:referral_listings(company_name)").order("created_at", { ascending: false }),
      ]);
      const all = (reqs ?? []) as unknown as (RequestRow & { listing: { company_name: string } | null })[];
      const profiles = await fetchPublicProfiles(all.map((r) => (r.referrer_id === uid ? r.requester_id : r.referrer_id)));
      const withOther = all.map((r) => ({ ...r, other: profiles.get(r.referrer_id === uid ? r.requester_id : r.referrer_id) ?? null }));
      return {
        uid,
        listings: listings ?? [],
        incoming: withOther.filter((r) => r.referrer_id === uid),
        outgoing: withOther.filter((r) => r.requester_id === uid),
      };
    },
  });
}

function Manage() {
  const { tab = "listings" } = Route.useSearch();
  const nav = useNavigate();
  const { data, isLoading } = useData();
  const pendingIn = data?.incoming.filter((r) => r.status === "pending").length ?? 0;

  return (
    <div className="p-4 md:p-8 max-w-5xl mx-auto">
      <Button variant="ghost" size="sm" asChild className="mb-4 -ml-2">
        <Link to="/dashboard/referrals"><ArrowLeft className="size-4" /> Browse referrals</Link>
      </Button>
      <div className="flex items-end justify-between gap-3 mb-6">
        <h1 className="text-3xl font-semibold tracking-tight">My referrals</h1>
        <Button asChild><Link to="/dashboard/referrals/new"><Plus className="size-4" /> New listing</Link></Button>
      </div>
      <Tabs value={tab} onValueChange={(v) => nav({ to: "/dashboard/referrals/manage", search: { tab: v as Tab }, replace: true })}>
        <TabsList className="mb-4">
          <TabsTrigger value="listings">My listings</TabsTrigger>
          <TabsTrigger value="incoming">Incoming{pendingIn > 0 && <span className="ml-1.5 rounded-full bg-primary text-primary-foreground text-[10px] px-1.5">{pendingIn}</span>}</TabsTrigger>
          <TabsTrigger value="outgoing">My requests</TabsTrigger>
        </TabsList>
        {isLoading || !data ? <Loader2 className="size-5 animate-spin" /> : (
          <>
            <TabsContent value="listings"><Listings listings={data.listings} /></TabsContent>
            <TabsContent value="incoming"><Requests reqs={data.incoming} side="incoming" /></TabsContent>
            <TabsContent value="outgoing"><Requests reqs={data.outgoing} side="outgoing" /></TabsContent>
          </>
        )}
      </Tabs>
    </div>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <div className="rounded-2xl border border-dashed border-border p-10 text-center text-muted-foreground">{children}</div>;
}

function Listings({ listings }: { listings: ListingRow[] }) {
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: ["referrals"] });
  const toggle = async (l: ListingRow) => {
    const { error } = await supabase.from("referral_listings").update({ is_active: !l.is_active }).eq("id", l.id);
    if (error) return toast.error(error.code === "23505" ? "You already have an active listing for this company." : error.message);
    refresh();
  };
  const remove = async (id: string) => {
    const { error } = await supabase.from("referral_listings").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Listing deleted");
    refresh();
  };
  if (!listings.length) return <Empty><p className="mb-3">You haven't offered any referrals yet.</p><Button size="sm" asChild><Link to="/dashboard/referrals/new">Create a listing</Link></Button></Empty>;
  return (
    <div className="space-y-3">
      {listings.map((l) => (
        <div key={l.id} className="rounded-xl border border-border p-4 flex flex-wrap items-center gap-4" style={{ background: "var(--gradient-card)" }}>
          <div className="flex-1 min-w-0">
            <Link to="/dashboard/referrals/$listingId" params={{ listingId: l.id }} className="font-semibold hover:text-primary">{l.company_name}</Link>
            <p className="text-sm text-muted-foreground">{formatFee(l.fee_amount, l.currency)} · {l.is_active ? "Active" : "Inactive"}</p>
          </div>
          <label className="flex items-center gap-2 text-sm"><Switch checked={l.is_active} onCheckedChange={() => toggle(l)} /> Active</label>
          <Button variant="outline" size="sm" asChild><Link to="/dashboard/referrals/edit/$listingId" params={{ listingId: l.id }}><Pencil className="size-4" /> Edit</Link></Button>
          <AlertDialog>
            <AlertDialogTrigger asChild><Button variant="ghost" size="sm"><Trash2 className="size-4" /></Button></AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete this listing?</AlertDialogTitle>
                <AlertDialogDescription>Requests on this listing will also be removed. This can't be undone.</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={() => remove(l.id)}>Delete</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      ))}
    </div>
  );
}

const STATUS_VARIANT: Record<string, "default" | "secondary" | "outline" | "destructive"> = {
  pending: "outline", accepted: "default", completed: "secondary", declined: "destructive", cancelled: "secondary",
};

function Requests({ reqs, side }: { reqs: Req[]; side: "incoming" | "outgoing" }) {
  const qc = useQueryClient();
  const setStatus = async (id: string, status: string) => {
    const { error } = await supabase.from("referral_requests").update({ status }).eq("id", id);
    if (error) return toast.error(error.message);
    toast.success(`Request ${REQUEST_STATUS_LABEL[status].toLowerCase()}`);
    qc.invalidateQueries({ queryKey: ["referrals", "requests"] });
  };
  if (!reqs.length) return <Empty>{side === "incoming" ? "No requests yet. They'll show up here when job seekers contact you." : <>You haven't requested any referrals yet. <Link to="/dashboard/referrals" className="underline">Browse referrers</Link></>}</Empty>;
  return (
    <div className="space-y-3">
      {reqs.map((r) => {
        const otherName = r.other?.full_name || (side === "incoming" ? "Job seeker" : "Referrer");
        const job = safeUrl(r.job_posting_url);
        const linkedin = safeUrl(r.other?.linkedin_url);
        const showContact = r.status === "accepted" || r.status === "completed";
        return (
          <div key={r.id} className="rounded-xl border border-border p-4 space-y-2" style={{ background: "var(--gradient-card)" }}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="font-semibold">{r.target_job_title} <span className="text-muted-foreground font-normal">at {r.listing?.company_name ?? "—"}</span></p>
                <p className="text-xs text-muted-foreground">{side === "incoming" ? "From" : "To"} {otherName} · {new Date(r.created_at).toLocaleDateString()}</p>
              </div>
              <Badge variant={STATUS_VARIANT[r.status]}>{REQUEST_STATUS_LABEL[r.status]}</Badge>
            </div>
            {side === "incoming" && <p className="text-sm whitespace-pre-wrap">{r.message}</p>}
            {side === "incoming" && r.additional_context && <p className="text-sm text-muted-foreground whitespace-pre-wrap">{r.additional_context}</p>}
            {job && <a href={job} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm text-primary hover:underline"><ExternalLink className="size-3.5" /> Job posting</a>}
            {showContact && (
              <div className="text-sm rounded-lg bg-muted/40 p-3">
                {linkedin ? (
                  <a href={linkedin} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-primary hover:underline"><Linkedin className="size-4" /> Continue on LinkedIn with {otherName}</a>
                ) : (
                  <span className="text-muted-foreground">{otherName} hasn't added a LinkedIn profile yet.</span>
                )}
              </div>
            )}
            <div className="flex flex-wrap gap-2 pt-1">
              {side === "incoming" && r.status === "pending" && (<>
                <Button size="sm" onClick={() => setStatus(r.id, "accepted")}>Accept</Button>
                <Button size="sm" variant="outline" onClick={() => setStatus(r.id, "declined")}>Decline</Button>
              </>)}
              {side === "incoming" && r.status === "accepted" && <Button size="sm" variant="outline" onClick={() => setStatus(r.id, "completed")}>Mark completed</Button>}
              {side === "outgoing" && r.status === "pending" && <Button size="sm" variant="outline" onClick={() => setStatus(r.id, "cancelled")}>Cancel request</Button>}
            </div>
          </div>
        );
      })}
    </div>
  );
}
