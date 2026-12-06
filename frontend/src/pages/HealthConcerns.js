import { useEffect, useState } from "react";
import { addDays, format } from "date-fns";
import { HeartPulse, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Bar, BarChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { AppLayout, Card, Eyebrow } from "@/components/AppLayout";
import { useAuth } from "@/context/AuthContext";
import { useProfile } from "@/context/ProfileContext";
import { apiPost, insertRow, listMealsBetween, listOwn } from "@/lib/api";
import { CONCERNS } from "@/lib/content";
import { NUTRIENTS } from "@/lib/nutrition";
import { mealTotals } from "@/lib/targets";
import { contextOf } from "@/pages/DietPlan";

const List = ({ title, items }) => items?.length > 0 && (
  <div><p className="font-semibold text-stone-900 text-sm">{title}</p><ul className="mt-1 list-disc pl-5 text-sm text-stone-600 space-y-0.5">{items.map((x) => <li key={x}>{x}</li>)}</ul></div>
);

const ReportView = ({ row }) => {
  const r = row.report;
  const chart = NUTRIENTS.map((n) => ({ name: n.label, pct: row.intake?.pct?.[n.key] ?? 0 }));
  return (
    <div data-testid="wellness-report" className="space-y-4">
      <Card className="bg-emerald-950 border-0 text-white">
        <p className="text-xs uppercase tracking-[0.18em] text-emerald-300 font-semibold">Concern overview · {row.concerns?.join(", ")}</p>
        <p className="mt-2 text-sm leading-relaxed">{r.overview}</p>
      </Card>
      <div className="grid lg:grid-cols-2 gap-4">
        <Card className="space-y-4">
          <List title="Possible nutrition-related factors" items={r.nutrition_factors} />
          <div><p className="font-semibold text-stone-900 text-sm">Relevant nutrients</p>
            <div className="mt-2 space-y-2">{r.relevant_nutrients?.map((n) => (
              <div key={n.nutrient} className="rounded-xl bg-emerald-50 p-3 text-sm"><b className="text-emerald-800">{n.nutrient}</b>: {n.why}
                {n.food_sources?.length > 0 && <p className="text-xs text-stone-600 mt-1">Sources: {n.food_sources.join(", ")}</p>}</div>
            ))}</div></div>
          <List title="Recommended foods" items={r.recommended_foods} />
        </Card>
        <Card className="space-y-4">
          <Eyebrow>Your average daily intake · last 7 days ({row.intake?.days_logged ?? 0} days logged), % of target</Eyebrow>
          <div className="h-48"><ResponsiveContainer><BarChart data={chart}>
            <XAxis dataKey="name" fontSize={10} tickLine={false} axisLine={false} /><YAxis fontSize={10} width={30} tickLine={false} axisLine={false} />
            <Tooltip formatter={(v) => [`${v}%`, "of target"]} /><ReferenceLine y={100} stroke="#F97316" strokeDasharray="4 4" /><Bar dataKey="pct" fill="#06B6D4" radius={[6, 6, 0, 0]} />
          </BarChart></ResponsiveContainer></div>
          <List title="Foods to include in meals" items={r.meal_suggestions?.map((m) => `${m.meal}: ${m.suggestion}`)} />
          <List title="Lifestyle suggestions" items={r.lifestyle} />
          <List title="General wellness advice" items={r.general_advice} />
          <div className="rounded-xl bg-red-50 border border-red-200 p-3"><List title="When to consult a doctor" items={r.see_doctor_when} /></div>
        </Card>
      </div>
      <p className="text-xs text-stone-500">General wellness information only, not a diagnosis, cure or prescription. See a qualified doctor for persistent or worrying symptoms.</p>
    </div>
  );
};

export default function HealthConcerns() {
  const { user } = useAuth();
  const { profile } = useProfile();
  const [sel, setSel] = useState([]);
  const [desc, setDesc] = useState("");
  const [reports, setReports] = useState([]);
  const [current, setCurrent] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { listOwn("wellness_reports", { limit: 20 }).then((r) => { setReports(r); setCurrent(r[0] || null); }).catch(() => setReports([])); }, []);

  const generate = async () => {
    setBusy(true);
    try {
      const end = addDays(new Date(new Date().setHours(0, 0, 0, 0)), 1);
      const meals = await listMealsBetween(addDays(end, -7).toISOString(), end.toISOString());
      const days = new Set(meals.map((m) => format(new Date(m.eaten_at), "yyyy-MM-dd"))).size || 1;
      const tot = mealTotals(meals);
      const ctx = contextOf(profile);
      const avg = Object.fromEntries(Object.entries(tot).map(([k, v]) => [k, Math.round(v / days)]));
      const intake = { concerns: sel, avg_per_day: avg, days_logged: meals.length ? days : 0, pct: Object.fromEntries(Object.entries(avg).map(([k, v]) => [k, Math.round((v / (ctx.targets[k] || 1)) * 100)])) };
      const { report } = await apiPost("/ai/wellness-report", { ...ctx, intake, concerns: sel, description: desc.trim() || null });
      const concern = await insertRow("health_concerns", { user_id: user.id, concerns: sel, description: desc.trim() || null });
      const row = await insertRow("wellness_reports", { user_id: user.id, health_concern_id: concern.id, report, intake });
      const full = { ...row, concerns: sel };
      setReports([full, ...reports]); setCurrent(full);
      toast.success("Wellness report saved");
    } catch (e) { toast.error(e.response?.data?.detail || e.message); } finally { setBusy(false); }
  };

  return (
    <AppLayout title="My Health Concerns" subtitle="Personalised wellness guidance based on your profile and logged meals">
      <div className="space-y-6">
        <Card className="space-y-4">
          <Eyebrow>Select your concerns</Eyebrow>
          <div className="grid sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {CONCERNS.map((c) => (
              <label key={c} className={`flex items-center gap-2 rounded-xl border p-3 text-sm cursor-pointer ${sel.includes(c) ? "border-emerald-600 bg-emerald-50" : "border-stone-200"}`}>
                <Checkbox data-testid={`concern-${c.toLowerCase().replace(/\s+/g, "-")}`} checked={sel.includes(c)} onCheckedChange={() => setSel(sel.includes(c) ? sel.filter((x) => x !== c) : [...sel, c])} />{c}
              </label>
            ))}
          </div>
          <Textarea data-testid="concern-description-input" maxLength={1500} value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Describe anything else (optional): how long, what you have noticed..." />
          <Button data-testid="generate-report-button" onClick={generate} disabled={!sel.length || busy || !profile} className="rounded-full bg-orange-500 hover:bg-orange-600 font-bold">
            {busy ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <HeartPulse className="h-4 w-4 mr-2" />}Generate wellness report
          </Button>
        </Card>
        {current && <ReportView row={{ ...current, concerns: current.concerns || current.intake?.concerns || [] }} />}
        {reports.length > 1 && (
          <Card><Eyebrow>Previous reports</Eyebrow>
            <div className="mt-2 flex flex-wrap gap-2">{reports.map((r) => (
              <button key={r.id} data-testid={`report-${r.id}`} onClick={() => setCurrent(r)} className={`rounded-full px-3 py-1.5 text-xs border ${current?.id === r.id ? "bg-emerald-700 text-white" : "border-stone-300"}`}>{format(new Date(r.created_at), "d MMM, h:mm a")}</button>
            ))}</div>
          </Card>
        )}
      </div>
    </AppLayout>
  );
}
