import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, Loader2, Sparkles, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { listings } from "@/lib/listings";
import { recommendVehicles, type Recommendation } from "@/lib/recommend.functions";

export function AiMatcher() {
  const run = useServerFn(recommendVehicles);
  const [f, setF] = useState({ from: "Chittoor", to: "Bengaluru", weight: "200", volume: "0.8", date: "2026-10-12" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [res, setRes] = useState<{ summary: string; picks: Recommendation[] } | null>(null);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setError(null); setRes(null);
    try {
      const r = await run({ data: { from: f.from, to: f.to, weightKg: Number(f.weight), volumeM3: Number(f.volume), date: f.date } });
      if (r.ok) setRes(r); else setError(r.error);
    } catch { setError("Couldn't get recommendations. Please try again."); }
    finally { setLoading(false); }
  }

  return <div className="rounded-lg border border-border bg-card p-5 shadow-panel md:p-7">
    <div className="flex items-center gap-2"><span className="flex h-9 w-9 items-center justify-center rounded-md bg-primary text-primary-foreground"><Sparkles size={18} /></span><div><h2 className="font-display text-lg font-bold text-navy">AI Vehicle Match</h2><p className="text-xs text-muted-foreground">Describe your parcel and get the best-fit example listings.</p></div></div>
    <form onSubmit={submit} className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_.6fr_.6fr_.8fr_auto] lg:items-end">
      {([["from", "From", "text"], ["to", "To", "text"], ["weight", "Weight (kg)", "number"], ["volume", "Volume (m³)", "number"], ["date", "Preferred date", "date"]] as const).map(([k, label, type]) =>
        <label key={k} className="block min-w-0"><span className="mb-1.5 block text-[11px] font-bold uppercase text-muted-foreground">{label}</span><Input type={type} value={f[k]} onChange={set(k)} required min={type === "number" ? "0.1" : undefined} step={type === "number" ? "0.1" : undefined} /></label>)}
      <Button type="submit" disabled={loading} className="h-10">{loading ? <><Loader2 className="animate-spin" size={16} /> Matching…</> : <>Recommend <ArrowRight size={16} /></>}</Button>
    </form>
    {error && <p role="alert" className="mt-4 rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</p>}
    {res && <div className="mt-5" role="status">
      <p className="text-sm text-foreground">{res.summary}</p>
      <div className="mt-4 grid gap-3 md:grid-cols-3">{res.picks.map((p, i) => { const l = listings.find(x => x.id === p.id)!; return <div key={p.id} className={`rounded-md border p-4 ${i === 0 ? "border-primary bg-sky-soft" : "border-border"}`}>
        <div className="flex items-center justify-between"><span className="text-[10px] font-bold uppercase text-primary">{i === 0 ? "Best match" : `Option ${i + 1}`}</span><span className="text-xs font-extrabold text-success">{p.score}% fit</span></div>
        <p className="mt-2 flex items-center gap-1.5 font-display text-sm font-bold text-navy"><Truck size={15} className="text-primary" />{l.from} <ArrowRight size={13} /> {l.to}</p>
        <p className="mt-1 text-[11px] text-muted-foreground">{l.date} · {l.when} · {l.type} · {l.capacityKg} kg / {l.volumeM3} m³ free · ₹{l.ratePerKg}/kg</p>
        <p className="mt-2 text-xs leading-5 text-foreground">{p.reason}</p>
      </div>; })}</div>
      <p className="mt-3 text-[11px] text-muted-foreground">AI suggestions from illustrative example listings. No real bookings are made.</p>
    </div>}
  </div>;
}
