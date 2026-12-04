import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/Logo";
import { Loader2, Check, AlertTriangle } from "lucide-react";

export const Route = createFileRoute("/unsubscribe")({
  component: UnsubscribePage,
  head: () => ({ meta: [{ title: "Unsubscribe — Launchpad" }] }),
});

type State = "loading" | "ready" | "already" | "invalid" | "submitting" | "done" | "error";

function UnsubscribePage() {
  const [state, setState] = useState<State>("loading");
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get("token");
    setToken(t);
    if (!t) { setState("invalid"); return; }
    fetch(`/email/unsubscribe?token=${encodeURIComponent(t)}`)
      .then(async (r) => {
        const data = await r.json();
        if (!r.ok) { setState("invalid"); return; }
        if (data.valid) setState("ready");
        else if (data.reason === "already_unsubscribed") setState("already");
        else setState("invalid");
      })
      .catch(() => setState("error"));
  }, []);

  const confirm = async () => {
    if (!token) return;
    setState("submitting");
    try {
      const res = await fetch("/email/unsubscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const data = await res.json();
      if (data.success) setState("done");
      else if (data.reason === "already_unsubscribed") setState("already");
      else setState("error");
    } catch { setState("error"); }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <div className="max-w-md w-full text-center rounded-2xl border border-border p-8" style={{ background: "var(--gradient-card, #FFFCF5)" }}>
        <div className="text-2xl mb-6 flex justify-center"><Logo size={36} /></div>
        {state === "loading" && <p className="text-muted-foreground"><Loader2 className="size-5 animate-spin inline" /> Checking your link…</p>}
        {state === "ready" && (
          <>
            <h1 className="text-xl font-semibold mb-2">Unsubscribe from Launchpad emails?</h1>
            <p className="text-sm text-muted-foreground mb-6">You'll stop receiving job digests, booking notifications, and other updates.</p>
            <Button onClick={confirm}>Confirm unsubscribe</Button>
          </>
        )}
        {state === "submitting" && <p className="text-muted-foreground"><Loader2 className="size-5 animate-spin inline" /> Unsubscribing…</p>}
        {state === "done" && (
          <>
            <Check className="size-8 text-primary mx-auto mb-2" />
            <h1 className="text-xl font-semibold mb-2">You're unsubscribed</h1>
            <p className="text-sm text-muted-foreground">You won't receive further emails from Launchpad.</p>
          </>
        )}
        {state === "already" && (
          <>
            <Check className="size-8 text-primary mx-auto mb-2" />
            <h1 className="text-xl font-semibold mb-2">Already unsubscribed</h1>
            <p className="text-sm text-muted-foreground">This email is no longer on our list.</p>
          </>
        )}
        {(state === "invalid" || state === "error") && (
          <>
            <AlertTriangle className="size-8 text-amber-500 mx-auto mb-2" />
            <h1 className="text-xl font-semibold mb-2">Link not valid</h1>
            <p className="text-sm text-muted-foreground">This unsubscribe link is invalid or expired. If you keep receiving emails, reply to one and we'll remove you.</p>
          </>
        )}
      </div>
    </div>
  );
}