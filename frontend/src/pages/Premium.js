import { useState } from "react";
import { Check, Crown } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AppLayout } from "@/components/AppLayout";
import { DURATIONS, PLANS } from "@/lib/content";

export default function Premium() {
  const [dur, setDur] = useState("monthly");
  return (
    <AppLayout title="Premium Plans" subtitle="Preview only: no payments are collected">
      <div className="space-y-6">
        <div className="flex flex-wrap gap-2">
          {DURATIONS.map(([k, l]) => (
            <button key={k} data-testid={`plan-duration-${k}`} onClick={() => setDur(k)}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold border ${dur === k ? "bg-emerald-950 text-white border-emerald-950" : "border-stone-300 text-stone-700"}`}>{l}</button>
          ))}
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          {PLANS.map((p, i) => (
            <div key={p.key} data-testid={`plan-card-${p.key}`} className={`relative rounded-3xl p-6 shadow-sm border ${i === 1 ? "bg-emerald-950 text-white border-emerald-950 shadow-xl" : i === 2 ? "bg-orange-500 text-white border-orange-500" : "bg-white border-stone-200"}`}>
              {p.prices && <span className="absolute top-5 right-5 rounded-full bg-lime-300 text-emerald-950 text-[11px] font-bold px-2.5 py-1">Coming Soon</span>}
              <Crown className="h-7 w-7" />
              <p className="mt-3 font-display text-2xl font-bold">{p.name}</p>
              <p data-testid={`plan-price-${p.key}`} className="mt-2 font-mono text-3xl font-bold">{p.prices ? `₹${p.prices[dur]}` : "₹0"}<span className="text-sm font-normal opacity-80"> / {p.prices ? DURATIONS.find((d) => d[0] === dur)[1].toLowerCase() : "forever"}</span></p>
              {p.prices && <p className="text-[11px] opacity-70">Sample price, subject to change</p>}
              <ul className="mt-5 space-y-2 text-sm">{p.features.map((f) => <li key={f} className="flex gap-2"><Check className="h-4 w-4 shrink-0 mt-0.5" />{f}</li>)}</ul>
              <Button data-testid={`plan-subscribe-${p.key}`} onClick={() => toast.info(p.prices ? "Premium services will be available soon." : "You're on the Free plan.")}
                className={`mt-6 w-full rounded-full font-bold ${i === 0 ? "bg-emerald-700 hover:bg-emerald-800" : "bg-white text-stone-900 hover:bg-stone-100"}`}>
                {p.prices ? "Subscribe" : "Current plan"}
              </Button>
            </div>
          ))}
        </div>
        <p className="text-xs text-stone-500">No payment gateway is connected. Subscribing does not charge you or activate any plan.</p>
      </div>
    </AppLayout>
  );
}
