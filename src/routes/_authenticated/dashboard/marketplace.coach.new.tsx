import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Loader2 } from "lucide-react";
import { ServiceForm, useProviderId } from "@/components/marketplace/ServiceForm";

export const Route = createFileRoute("/_authenticated/dashboard/marketplace/coach/new")({ component: NewService });

function NewService() {
  const { providerId, loading } = useProviderId();
  if (loading || !providerId) return <div className="p-8 text-center text-muted-foreground"><Loader2 className="size-5 animate-spin inline" /></div>;
  return (
    <div className="p-4 md:p-8 max-w-2xl mx-auto">
      <Button variant="ghost" size="sm" asChild className="mb-4 -ml-2">
        <Link to="/dashboard/marketplace/coach"><ArrowLeft className="size-4" /> Coach dashboard</Link>
      </Button>
      <h1 className="text-3xl font-semibold tracking-tight mb-2">New service</h1>
      <p className="text-sm text-muted-foreground mb-6">Set it up once. You can edit anytime.</p>
      <ServiceForm providerId={providerId} />
    </div>
  );
}