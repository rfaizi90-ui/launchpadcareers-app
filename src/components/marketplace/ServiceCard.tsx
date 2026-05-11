import { Link } from "@tanstack/react-router";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Star, Clock } from "lucide-react";
import { categoryEmoji, categoryLabel, formatPrice, initials, type ServiceWithProvider } from "@/lib/marketplace";

export function ServiceCard({ service, rating, reviewCount }: { service: ServiceWithProvider; rating?: number; reviewCount?: number }) {
  const profile = service.providers?.profiles;
  const name = profile?.full_name || profile?.username || "Coach";
  const role = [profile?.current_position, profile?.company].filter(Boolean).join(" @ ");

  return (
    <Link
      to="/dashboard/marketplace/$serviceId"
      params={{ serviceId: service.id }}
      className="group rounded-2xl border border-border p-5 hover:border-primary/40 transition flex flex-col gap-4 min-w-0"
      style={{ background: "var(--gradient-card)" }}
    >
      <div className="flex items-start gap-3 min-w-0">
        <Avatar className="size-11 border border-border shrink-0">
          <AvatarImage src={profile?.avatar_url ?? undefined} alt="" />
          <AvatarFallback>{initials(name)}</AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <p className="font-medium text-sm truncate">{name}</p>
          {role && <p className="text-xs text-muted-foreground truncate">{role}</p>}
        </div>
      </div>

      <div className="min-w-0">
        <div className="flex items-center gap-2 mb-1.5 text-xs text-muted-foreground">
          <span>{categoryEmoji(service.category)}</span>
          <span>{categoryLabel(service.category)}</span>
        </div>
        <h3 className="font-semibold text-base leading-snug group-hover:text-primary transition line-clamp-2">{service.title}</h3>
        {service.short_description && (
          <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{service.short_description}</p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
        {typeof rating === "number" && reviewCount && reviewCount > 0 ? (
          <span className="inline-flex items-center gap-1">
            <Star className="size-3 fill-current text-amber-500" />
            {rating.toFixed(1)} <span className="opacity-60">({reviewCount})</span>
          </span>
        ) : (
          <span className="opacity-60">New</span>
        )}
        <span className="inline-flex items-center gap-1"><Clock className="size-3" />{service.duration_minutes} min</span>
      </div>

      <div className="flex items-end justify-between pt-2 border-t border-border">
        <div>
          <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Starting at</p>
          <p className="font-semibold text-lg">{formatPrice(service.price_cents)}</p>
        </div>
        <Button size="sm" variant="default" className="pointer-events-none">Book session</Button>
      </div>
    </Link>
  );
}

export function ServiceCardSkeleton() {
  return (
    <div className="rounded-2xl border border-border p-5 animate-pulse" style={{ background: "var(--gradient-card)" }}>
      <div className="flex gap-3 mb-4">
        <div className="size-11 rounded-full bg-muted" />
        <div className="flex-1 space-y-2">
          <div className="h-3 bg-muted rounded w-1/2" />
          <div className="h-2 bg-muted rounded w-1/3" />
        </div>
      </div>
      <div className="space-y-2 mb-4">
        <div className="h-3 bg-muted rounded w-1/4" />
        <div className="h-4 bg-muted rounded w-3/4" />
        <div className="h-3 bg-muted rounded w-full" />
      </div>
      <div className="h-8 bg-muted rounded" />
    </div>
  );
}