import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Search, Sparkles, Calendar, Briefcase, LayoutDashboard } from "lucide-react";
import { CATEGORIES, initials, type ServiceWithProvider } from "@/lib/marketplace";
import { ServiceCard, ServiceCardSkeleton } from "@/components/marketplace/ServiceCard";

export const Route = createFileRoute("/_authenticated/dashboard/marketplace/")({ component: Marketplace });

function Marketplace() {
  const [queryInput, setQueryInput] = useState("");
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [browsing, setBrowsing] = useState(false);
  const hasSearched = browsing || query.trim().length > 0 || activeCategory !== null;

  const { data: isProvider } = useQuery({
    queryKey: ["marketplace", "is-provider"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return false;
      const { data } = await supabase.from("providers").select("id").eq("user_id", user.id).maybeSingle();
      return !!data;
    },
  });

  const { data: services, isLoading } = useQuery({
    queryKey: ["marketplace", "services", query, activeCategory],
    enabled: hasSearched,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("services")
        .select("*, providers!inner(*)")
        .eq("status", "published")
        .order("created_at", { ascending: false })
        .limit(60);
      if (error) throw error;
      const rows = (data ?? []) as unknown as ServiceWithProvider[];
      const profileIds = Array.from(new Set(rows.map((s) => s.providers?.user_id).filter(Boolean) as string[]));
      const { data: profiles } = profileIds.length
        ? await supabase
            .from("profiles")
            .select("id, full_name, username, avatar_url, current_position, company")
            .in("id", profileIds)
        : { data: [] };
      const profilesById = new Map((profiles ?? []).map((p) => [p.id, p]));
      return rows.map((s) => ({
        ...s,
        providers: s.providers ? { ...s.providers, profiles: profilesById.get(s.providers.user_id) ?? null } : null,
      })) as ServiceWithProvider[];
    },
  });

  const { data: ratings } = useQuery({
    queryKey: ["marketplace", "ratings"],
    enabled: hasSearched,
    queryFn: async () => {
      const { data } = await supabase.from("reviews").select("provider_id, rating");
      const map = new Map<string, { sum: number; count: number }>();
      (data ?? []).forEach((r) => {
        const e = map.get(r.provider_id) ?? { sum: 0, count: 0 };
        e.sum += r.rating; e.count += 1;
        map.set(r.provider_id, e);
      });
      return map;
    },
  });

  const filtered = useMemo(() => {
    if (!services) return [];
    const q = query.trim().toLowerCase();
    return services.filter((s) => {
      if (activeCategory && s.category !== activeCategory) return false;
      if (!q) return true;
      const profile = s.providers?.profiles;
      const hay = [s.title, s.short_description, s.description, profile?.full_name, profile?.current_position, profile?.company, ...(s.tags ?? [])]
        .filter(Boolean).join(" ").toLowerCase();
      return hay.includes(q);
    });
  }, [services, query, activeCategory]);

  const featuredProviders = useMemo(() => {
    if (!services) return [];
    const seen = new Set<string>();
    const out: ServiceWithProvider[] = [];
    for (const s of services) {
      if (!s.providers || seen.has(s.providers.id)) continue;
      seen.add(s.providers.id);
      out.push(s);
      if (out.length >= 4) break;
    }
    return out;
  }, [services]);

  const submitSearch = (e: React.FormEvent) => { e.preventDefault(); setQuery(queryInput); setBrowsing(true); };

  return (
    <div className="p-4 md:p-8 max-w-6xl mx-auto pb-24 md:pb-8">
      <div className="mb-8 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl font-semibold tracking-tight">Marketplace</h1>
          <p className="text-sm text-muted-foreground mt-1.5 max-w-xl">
            Book real career help from coaches who've been where you want to go.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" asChild>
            <Link to="/dashboard/marketplace/sessions"><Calendar className="size-4" /> My sessions</Link>
          </Button>
          {isProvider ? (
            <Button asChild>
              <Link to="/dashboard/marketplace/coach"><LayoutDashboard className="size-4" /> Coach dashboard</Link>
            </Button>
          ) : (
            <Button asChild>
              <Link to="/dashboard/marketplace/become-coach"><Sparkles className="size-4" /> Become a coach</Link>
            </Button>
          )}
        </div>
      </div>

      <form onSubmit={submitSearch} className="flex gap-2 mb-5">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            value={queryInput}
            onChange={(e) => setQueryInput(e.target.value)}
            placeholder="Search coaches, skills, or services…"
            className="pl-10 h-12 text-base"
          />
        </div>
        <Button type="submit" size="lg" className="h-12">
          <Search className="size-4" /> Search
        </Button>
      </form>

      <div className="flex gap-2 overflow-x-auto pb-3 mb-8 -mx-4 px-4 md:mx-0 md:px-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <button
          onClick={() => { setActiveCategory(null); setBrowsing(true); }}
          className={`shrink-0 px-4 py-2 rounded-full text-sm border transition ${activeCategory === null ? "bg-primary text-primary-foreground border-primary" : "bg-background border-border hover:border-primary/40"}`}
        >
          All
        </button>
        {CATEGORIES.map((c) => (
          <button
            key={c.value}
            onClick={() => { setActiveCategory(activeCategory === c.value ? null : c.value); setBrowsing(true); }}
            className={`shrink-0 px-4 py-2 rounded-full text-sm border transition inline-flex items-center gap-1.5 ${activeCategory === c.value ? "bg-primary text-primary-foreground border-primary" : "bg-background border-border hover:border-primary/40"}`}
          >
            <span>{c.emoji}</span> {c.label}
          </button>
        ))}
      </div>

      {hasSearched && featuredProviders.length > 0 && !activeCategory && !query && (
        <section className="mb-10">
          <h2 className="text-lg font-semibold mb-3">Featured coaches</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {featuredProviders.map((s) => {
              const p = s.providers?.profiles;
              const name = p?.full_name || p?.username || "Coach";
              return (
                <Link
                  key={s.providers!.id}
                  to="/dashboard/marketplace/$serviceId"
                  params={{ serviceId: s.id }}
                  className="rounded-xl border border-border p-4 text-center hover:border-primary/40 transition"
                  style={{ background: "var(--gradient-card)" }}
                >
                  <Avatar className="size-14 mx-auto mb-2 border border-border">
                    <AvatarImage src={p?.avatar_url ?? undefined} alt="" />
                    <AvatarFallback>{initials(name)}</AvatarFallback>
                  </Avatar>
                  <p className="font-medium text-sm truncate">{name}</p>
                  <p className="text-xs text-muted-foreground truncate">{p?.current_position || "Coach"}</p>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {hasSearched ? (
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-semibold">
              {activeCategory ? CATEGORIES.find((c) => c.value === activeCategory)?.label : "Search results"}
            </h2>
            {filtered.length > 0 && <span className="text-xs text-muted-foreground">{filtered.length} {filtered.length === 1 ? "service" : "services"}</span>}
          </div>

          {isLoading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => <ServiceCardSkeleton key={i} />)}
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState onClear={() => { setQuery(""); setQueryInput(""); setActiveCategory(null); }} hasFilters={Boolean(query || activeCategory)} />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((s) => {
                const r = ratings?.get(s.providers?.id ?? "");
                return <ServiceCard key={s.id} service={s} rating={r ? r.sum / r.count : undefined} reviewCount={r?.count} />;
              })}
            </div>
          )}
        </section>
      ) : (
        <section className="rounded-2xl border border-dashed border-border p-12 text-center text-muted-foreground">
          <Search className="size-10 mx-auto mb-3 opacity-50" />
          <p className="mb-4">Search above or pick a category to discover coaches.</p>
          <Button variant="outline" size="sm" onClick={() => setBrowsing(true)}>Browse all services</Button>
        </section>
      )}

      <section className="mt-12 rounded-2xl border-2 border-dashed border-border p-8 md:p-10 text-center" style={{ background: "var(--gradient-card)" }}>
        <Briefcase className="size-10 mx-auto mb-3 text-primary" />
        <h2 className="text-2xl font-semibold mb-2">Have career experience to share?</h2>
        <p className="text-muted-foreground max-w-md mx-auto mb-5">Earn money on the side coaching the next generation. Set your own price and schedule.</p>
        <Button size="lg" asChild>
          <Link to="/dashboard/marketplace/become-coach"><Sparkles className="size-4" /> Become a coach</Link>
        </Button>
      </section>

      <div className="md:hidden fixed bottom-4 inset-x-4 z-30">
        <Button size="lg" className="w-full shadow-lg" asChild>
          <Link to="/dashboard/marketplace/become-coach"><Sparkles className="size-4" /> Become a coach</Link>
        </Button>
      </div>
    </div>
  );
}

function EmptyState({ onClear, hasFilters }: { onClear: () => void; hasFilters: boolean }) {
  return (
    <div className="rounded-2xl border border-dashed border-border p-12 text-center text-muted-foreground">
      <p className="mb-3">No services match your search.</p>
      {hasFilters && <Button variant="outline" size="sm" onClick={onClear}>Clear filters</Button>}
    </div>
  );
}
