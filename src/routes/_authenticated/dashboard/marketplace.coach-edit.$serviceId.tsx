import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Loader2 } from "lucide-react";
import { ServiceForm, useProviderId } from "@/components/marketplace/ServiceForm";
import type { ServiceRow } from "@/lib/marketplace";

export const Route = createFileRoute("/_authenticated/dashboard/marketplace/coach-edit/$serviceId")({ component: EditService });

function EditService() {
  const { serviceId } = Route.useParams();
  const { providerId, loading } = useProviderId();
  const { data: service, isLoading } = useQuery({
    queryKey: ["coach", "service", serviceId],
    enabled: !!providerId,
    queryFn: async () => {
      const { data, error } = await supabase.from("services").select("*").eq("id", serviceId).maybeSingle();
      if (error) throw error;
      return data as ServiceRow | null;
    },
  });

  if (loading || isLoading || !providerId) return <div className="p-8 text-center text-muted-foreground"><Loader2 className="size-5 animate-spin inline" /></div>;
  if (!service) return <div className="p-8 text-center text-muted-foreground">Service not found.</div>;

  return (
    <div className="p-4 md:p-8 max-w-2xl mx-auto">
      <Button variant="ghost" size="sm" asChild className="mb-4 -ml-2">
        <Link to="/dashboard/marketplace/coach"><ArrowLeft className="size-4" /> Coach dashboard</Link>
      </Button>
      <h1 className="text-3xl font-semibold tracking-tight mb-2">Edit service</h1>
      <p className="text-sm text-muted-foreground mb-6">Make changes and save.</p>
      <ServiceForm providerId={providerId} service={service} />
    </div>
  );
}