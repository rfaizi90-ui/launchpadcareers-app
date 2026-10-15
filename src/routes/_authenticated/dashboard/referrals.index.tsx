import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Plus, Inbox, Building2 } from "lucide-react";
import { initials } from "@/lib/marketplace";
import { fetchPublicProfiles, formatFee, type ListingRow, type PublicProfile } from "@/lib/referrals";

export const Route = createFileRoute("/_authenticated/dashboard/referrals/")({ component: Referrals });

type Item = ListingRow & { profile: PublicProfile | null };

function Referrals() {
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [minFee, setMinFee] = useState("");
  const [maxFee, setMaxFee] = useState("");
  const [sort, setSort] = useState<"newest" | "fee">("newest");

  const { data, isLoading } = useQuery({
    queryKey: ["referrals", "browse"],
    queryFn: async (): Promise<Item[]> => {
      const { data, error } = await supabase.from("referral_listings").select("*").eq("is_active", true).order("created_at", { ascending: false }).limit(300);
      if (error) throw error;
      const profiles = await fetchPublicProfiles((data ?? []).map((l) => l.user_id));
      return (data ?? []).map((l) => ({ ...l, profile: profiles.get(l.user_id) ?? null }));
    },
  });

  const companies = useMemo(() => Array.from(new Set((data ?? []).map((l) => l.company_name))).sort(), [data]);

  const filtered = useMemo(() => {
    const c = company.trim().toLowerCase();
    const r = role.trim().toLowerCase();
    const min = parseFloat(minFee); const max = parseFloat(maxFee);
    const out = (data ?? []).filter((l) => {
      const fee = Number(l.fee_amount);
      if (c && !l.company_name.toLowerCase().includes(c)) return false;
      if (r && !l.eligible_roles.some((x) => x.toLowerCase().includes(r))) return false;
      if (!isNaN(min) && fee < min) return false;
      if (!isNaN(max) && fee > max) return false;
      return true;
    });
    if (sort === "fee") out.sort((a, b) => Number(a.fee_amount) - Number(b.fee_amount));
    return out;
  }, [data, company, role, minFee, maxFee, sort]);

  const hasFilters = company || role || minFee || maxFee;

  return (
    <div className="p-4 md:p-8 max-w-6xl mx-auto">
      <div className="mb-8 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl font-semibold tracking-tight flex items-center gap-3">
            Referrals <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-[var(--sun)] text-cream">Beta</span>
          </h1>
          <p className="text-sm text-muted-foreground mt-1.5 max-w-xl">Find people who can refer you at the company you want to work for.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" asChild><Link to="/dashboard/referrals/manage"><Inbox className="size-4" /> My referrals</Link></Button>
          <Button asChild><Link to="/dashboard/referrals/new"><Plus className="size-4" /> Offer referrals</Link></Button>
        </div>
      </div>

      <div className="relative mb-3">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
        <Input list="ref-companies" value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Search by company (e.g. Meta, Stripe)…" className="pl-10 h-12 text-base" />
        <datalist id="ref-companies">{companies.map((c) => <option key={c} value={c} />)}</datalist>
      </div>
      <div className="flex flex-wrap gap-2 mb-8">
        <Input value={role} onChange={(e) => setRole(e.target.value)} placeholder="Role (e.g. Product)" className="w-44" />
        <Input type="number" min={0} value={minFee} onChange={(e) => setMinFee(e.target.value)} placeholder="Min fee" className="w-28" />
        <Input type="number" min={0} value={maxFee} onChange={(e) => setMaxFee(e.target.value)} placeholder="Max fee" className="w-28" />
        <Select value={sort} onValueChange={(v) => setSort(v as "newest" | "fee")}>
          <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="newest">Newest</SelectItem>
            <SelectItem value="fee">Lowest fee</SelectItem>
          </SelectContent>
        </Select>
        {hasFilters && <Button variant="ghost" onClick={() => { setCompany(""); setRole(""); setMinFee(""); setMaxFee(""); }}>Clear</Button>}
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-56 rounded-2xl border border-border bg-muted/30 animate-pulse" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-12 text-center text-muted-foreground">
          <Building2 className="size-10 mx-auto mb-3 opacity-50" />
          <p className="mb-1">{hasFilters ? "No referrers match your search yet." : "No referral listings yet."}</p>
          <p className="text-sm mb-4">Try a different company, or be the first to offer referrals at yours.</p>
          <Button variant="outline" size="sm" asChild><Link to="/dashboard/referrals/new">Offer referrals</Link></Button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((l) => <ListingCard key={l.id} l={l} />)}
        </div>
      )}
    </div>
  );
}

function ListingCard({ l }: { l: Item }) {
  const name = l.profile?.full_name || "Referrer";
  const role = [l.profile?.current_position, l.profile?.company].filter(Boolean).join(" @ ");
  return (
    <Link to="/dashboard/referrals/$listingId" params={{ listingId: l.id }} className="group rounded-2xl border border-border p-5 hover:border-primary/40 transition flex flex-col gap-4 min-w-0" style={{ background: "var(--gradient-card)" }}>
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-semibold text-lg leading-snug group-hover:text-primary transition truncate">{l.company_name}</h3>
        <span className="font-semibold shrink-0">{formatFee(l.fee_amount, l.currency)}</span>
      </div>
      <div className="flex items-center gap-3 min-w-0">
        <Avatar className="size-9 border border-border shrink-0">
          <AvatarImage src={l.profile?.avatar_url ?? undefined} alt="" />
          <AvatarFallback>{initials(name)}</AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <p className="text-sm font-medium truncate">{name}</p>
          {role && <p className="text-xs text-muted-foreground truncate">{role}</p>}
        </div>
      </div>
      <p className="text-sm text-muted-foreground line-clamp-2">{l.description}</p>
      {l.eligible_roles.length > 0 && (
        <div className="flex flex-wrap gap-1">{l.eligible_roles.slice(0, 4).map((r) => <Badge key={r} variant="secondary" className="font-normal">{r}</Badge>)}</div>
      )}
      <div className="mt-auto pt-3 border-t border-border">
        <Button size="sm" className="pointer-events-none w-full">View & contact</Button>
      </div>
    </Link>
  );
}
