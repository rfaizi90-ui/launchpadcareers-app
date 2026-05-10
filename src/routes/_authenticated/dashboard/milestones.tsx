import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { BookHeart, Trash2 } from "lucide-react";

export const Route = createFileRoute("/_authenticated/dashboard/milestones")({ component: Milestones });

function Milestones() {
  if (typeof window !== "undefined") {
    try {
      if (localStorage.getItem("milestones:new")) {
        localStorage.removeItem("milestones:new");
        window.dispatchEvent(new Event("milestones:new"));
      }
    } catch {}
  }
  const [items, setItems] = useState<any[]>([]);
  const [premium, setPremium] = useState(false);
  const [form, setForm] = useState({ title: "", situation: "", action: "", result: "", skills_demonstrated: "" });

  const load = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data: p } = await supabase.from("profiles").select("subscription_tier").eq("id", user.id).single();
    setPremium(p?.subscription_tier === "premium");
    const { data } = await supabase.from("milestones").select("*").eq("user_id", user.id).order("created_at", { ascending: false });
    setItems(data || []);
  };
  useEffect(() => { load(); }, []);

  const add = async () => {
    if (!form.title) return toast.error("Title required");
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { error } = await supabase.from("milestones").insert({
      user_id: user.id, ...form,
      skills_demonstrated: form.skills_demonstrated.split(",").map((s) => s.trim()).filter(Boolean),
    });
    if (error) return toast.error(error.message);
    toast.success("Milestone added");
    setForm({ title: "", situation: "", action: "", result: "", skills_demonstrated: "" });
    load();
  };

  const del = async (id: string) => { await supabase.from("milestones").delete().eq("id", id); load(); };

  if (!premium) {
    return (
      <div className="p-4 md:p-8 max-w-2xl mx-auto text-center">
        <img src="/brand/spot/stars.svg" alt="" className="size-28 mx-auto mb-5 select-none" draggable={false} />
        <h1 className="text-3xl font-semibold">Career memory bank</h1>
        <p className="text-muted-foreground mt-2 mb-6">Build a private bank of your achievements. Premium feature.</p>
        <a href="/dashboard/settings"><Button>Upgrade to premium</Button></a>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 max-w-4xl mx-auto">
      <div className="flex items-center gap-3 mb-2">
        <h1 className="text-3xl font-semibold tracking-tight">Career memory bank</h1>
        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-md border-2 border-ink bg-butter">Premium</span>
      </div>
      <h2 className="text-base text-muted-foreground mb-6 max-w-3xl">
        Capture your proudest professional wins here — projects you led, problems you solved, results you delivered. The Response Generator pulls from this bank to draft honest, specific answers to application questions in your voice.
      </h2>
      <div className="rounded-2xl border border-border p-6 mb-6 space-y-3" style={{ background: "var(--gradient-card)" }}>
        <div><Label>Title</Label><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
        <div><Label>Situation</Label><Textarea rows={2} value={form.situation} onChange={(e) => setForm({ ...form, situation: e.target.value })} /></div>
        <div><Label>Action</Label><Textarea rows={2} value={form.action} onChange={(e) => setForm({ ...form, action: e.target.value })} /></div>
        <div><Label>Result</Label><Textarea rows={2} value={form.result} onChange={(e) => setForm({ ...form, result: e.target.value })} /></div>
        <div><Label>Skills (comma separated)</Label><Input value={form.skills_demonstrated} onChange={(e) => setForm({ ...form, skills_demonstrated: e.target.value })} /></div>
        <Button onClick={add}>Add milestone</Button>
      </div>
      <div className="grid gap-3">
        {items.length === 0 && (
          <div className="rounded-2xl border border-dashed border-border p-10 text-center text-muted-foreground" style={{ background: "var(--gradient-card)" }}>
            <img src="/brand/spot/stars.svg" alt="" className="size-20 mx-auto mb-3 select-none opacity-90" draggable={false} />
            <p>No milestones yet — add your first win above.</p>
          </div>
        )}
        {items.map((m) => (
          <div key={m.id} className="rounded-xl border border-border p-4 flex justify-between gap-4">
            <div className="min-w-0">
              <h3 className="font-semibold">{m.title}</h3>
              <p className="text-sm text-muted-foreground line-clamp-2 mt-1">{m.result}</p>
            </div>
            <Button size="icon" variant="ghost" onClick={() => del(m.id)}><Trash2 className="size-4" /></Button>
          </div>
        ))}
      </div>
    </div>
  );
}