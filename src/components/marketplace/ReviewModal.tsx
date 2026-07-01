import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Star, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { authStore } from "@/lib/auth-store";
import { toast } from "sonner";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  bookingId: string;
  providerId: string;
  coachName?: string;
  onSubmitted?: () => void;
}

export function ReviewModal({ open, onOpenChange, bookingId, providerId, coachName, onSubmitted }: Props) {
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [text, setText] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const submit = async () => {
    if (rating < 1) { toast.error("Pick a star rating"); return; }
    setSubmitting(true);
    try {
      await authStore.ready(); const user = authStore.user;
      if (!user) throw new Error("Not signed in");
      const { error } = await supabase.from("reviews").insert({
        booking_id: bookingId,
        reviewer_id: user.id,
        provider_id: providerId,
        rating,
        review_text: text.trim() || null,
      });
      if (error) throw error;
      toast.success("Review submitted — thanks!");
      onSubmitted?.();
      onOpenChange(false);
      setRating(0); setText("");
    } catch (e: any) {
      toast.error(e.message || "Couldn't submit review");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Leave a review</DialogTitle>
          <DialogDescription>How was your session{coachName ? ` with ${coachName}` : ""}?</DialogDescription>
        </DialogHeader>
        <div className="flex justify-center gap-1 py-2">
          {[1,2,3,4,5].map((n) => (
            <button key={n} type="button" onMouseEnter={() => setHover(n)} onMouseLeave={() => setHover(0)} onClick={() => setRating(n)} className="p-1">
              <Star className={`size-8 transition ${(hover || rating) >= n ? "fill-primary text-primary" : "text-muted-foreground"}`} />
            </button>
          ))}
        </div>
        <Textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="Share what worked well (optional)" rows={4} maxLength={1000} />
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={submitting}>Cancel</Button>
          <Button onClick={submit} disabled={submitting}>
            {submitting && <Loader2 className="size-4 animate-spin" />} Submit review
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}