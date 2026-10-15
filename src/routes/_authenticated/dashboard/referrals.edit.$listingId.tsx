import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Loader2 } from "lucide-react";
import { ListingForm } from "@/components/referrals/ListingForm";

export const Route = createFileRoute("/_authenticated/dashboard/referrals/edit/$listingId")({ component: EditListing });

function EditListing() {
  const { listingId } = Route.useParams();
  const { data, isLoading } = useQuery({
    queryKey: ["referrals", "listing", listingId],
    queryFn: async () => {
      const { data, error } = await supabase.from("referral_listings").select("*").eq("id", listingId).maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  return (
    <div className="p-4 md:p-8 max-w-2xl mx-auto">
      <Button variant="ghost" size="sm" asChild className="mb-4 -ml-2">
        <Link to="/dashboard/referrals/manage"><ArrowLeft className="size-4" /> My referrals</Link>
      </Button>
      <h1 className="text-3xl font-semibold tracking-tight mb-6">Edit listing</h1>
      {isLoading ? <Loader2 className="size-5 animate-spin" /> : data ? <ListingForm listing={data} /> : <p className="text-muted-foreground">Listing not found.</p>}
    </div>
  );
}
