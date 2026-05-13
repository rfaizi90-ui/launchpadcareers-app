import { useEffect, useMemo, useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { MapPin } from "lucide-react";
import { suggestLocations } from "@/lib/locations";

export function LocationAutocomplete({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const suggestions = useMemo(() => suggestLocations(value, 8), [value]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const pick = (label: string) => { onChange(label); setOpen(false); };

  return (
    <div className="relative" ref={wrapperRef}>
      <Input
        value={value}
        placeholder="City, region, or country"
        onChange={(e) => { onChange(e.target.value); setOpen(true); setHighlight(0); }}
        onFocus={() => setOpen(true)}
        required
        autoComplete="off"
        onKeyDown={(e) => {
          if (!open || suggestions.length === 0) return;
          if (e.key === "ArrowDown") { e.preventDefault(); setHighlight((h) => Math.min(h + 1, suggestions.length - 1)); }
          else if (e.key === "ArrowUp") { e.preventDefault(); setHighlight((h) => Math.max(h - 1, 0)); }
          else if (e.key === "Enter") { e.preventDefault(); pick(suggestions[highlight].label); }
          else if (e.key === "Escape") setOpen(false);
        }}
      />
      {open && suggestions.length > 0 && (
        <div className="absolute z-20 mt-1 w-full rounded-lg border border-border bg-popover shadow-lg max-h-72 overflow-auto">
          {suggestions.map((s, i) => (
            <button
              type="button"
              key={s.label}
              onMouseDown={(e) => { e.preventDefault(); pick(s.label); }}
              onMouseEnter={() => setHighlight(i)}
              className={`w-full text-left px-3 py-2 text-sm flex items-center gap-2 ${i === highlight ? "bg-accent text-accent-foreground" : "hover:bg-accent/50"}`}
            >
              <MapPin className="size-3 text-muted-foreground" /> {s.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}