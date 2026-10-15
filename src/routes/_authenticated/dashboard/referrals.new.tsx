import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { ListingForm } from "@/components/referrals/ListingForm";

export const Route = createFileRoute("/_authenticated/dashboard/referrals/new")({ component: NewListing });

function NewListing() {
  return (
    <div className="p-4 md:p-8 max-w-2xl mx-auto">
      <Button variant="ghost" size="sm" asChild className="mb-4 -ml-2">
        <Link to="/dashboard/referrals/manage"><ArrowLeft className="size-4" /> My referrals</Link>
      </Button>
      <h1 className="text-3xl font-semibold tracking-tight mb-2">Offer referrals</h1>
      <p className="text-sm text-muted-foreground mb-6">Let job seekers know which company you can refer them to.</p>
      <ListingForm />
    </div>
  );
}
