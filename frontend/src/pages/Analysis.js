import { useCallback, useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis, ReferenceLine } from "recharts";
import { Button } from "@/components/ui/button";
import { AppLayout, Card, Eyebrow } from "@/components/AppLayout";
import { AddToMealButton } from "@/components/AddToMealButton";
import { useProfile } from "@/context/ProfileContext";
import { listFoods, listMeals } from "@/lib/api";
import { NUTRIENTS, mealLabel } from "@/lib/nutrition";
import { recommend } from "@/lib/recommend";
import { DIETS, label, mealTotals, targetsOf } from "@/lib/targets";
import { plural } from "@/lib/utils";

const status = (key, v, t) => {
  if (["sugar", "sodium"].includes(key)) return v > t ? ["Above limit", "bg-red-100 text-red-700"] : ["Within limit", "bg-emerald-100 text-emerald-800"];
  const r = v / (t || 1);
  return r < 0.5 ? ["May be insufficient", "bg-yellow-100 text-yellow-800"] : r < 0.9 ? ["Getting there", "bg-cyan-100 text-cyan-800"] : r <= 1.15 ? ["On target", "bg-emerald-100 text-emerald-800"] : ["Above target", "bg-orange-100 text-orange-800"];
};

export default function Analysis() {
  const { profile } = useProfile();
  const [meals, setMeals] = useState(null);
  const [foods, setFoods] = useState([]);
  const [recs, setRecs] = useState(null);

  const load = useCallback(() => listMeals(new Date()).then(setMeals).catch((e) => toast.error(e.message)), []);
  useEffect(() => { load(); listFoods().then(setFoods).catch(() => setFoods([])); }, [load]);

  const totals = mealTotals(meals || []);
  const targets = targetsOf(profile);
  const chart = NUTRIENTS.map((n) => ({ name: n.label, pct: Math.round((totals[n.key] / (targets[n.key] || 1)) * 100) }));
  const improve = () => {
    if (!foods.length) return toast.error("Food database not available. Run the platform SQL migration in Supabase.");
    setRecs(recommend(foods, profile, totals, targets));
  };

  return (
    <AppLayout title="My Nutrition Analysis" subtitle={`Today's intake vs your targets · ${label(DIETS, profile?.diet_type)}`}
      action={<Button data-testid="improve-diet-button" onClick={improve} className="rounded-full bg-orange-500 hover:bg-orange-600 font-bold"><Sparkles className="h-4 w-4 mr-1" />Improve My Diet</Button>}>
      <div className="space-y-6">
        <div className="grid lg:grid-cols-2 gap-6">
          <Card data-testid="analysis-table">
            <Eyebrow>Nutrients consumed today · {plural(meals?.length ?? 0, "entry", "entries")}</Eyebrow>
            <div className="mt-3 divide-y divide-stone-100">
              {NUTRIENTS.map((n) => {
                const [s, cls] = status(n.key, totals[n.key], targets[n.key]);
                return (
                  <div key={n.key} className="flex items-center justify-between py-2.5 text-sm">
                    <span className={`font-semibold w-24 ${n.color}`}>{n.label}</span>
                    <span data-testid={`analysis-${n.key}-value`} className="font-mono">{Math.round(totals[n.key])} / {targets[n.key]} {n.unit}</span>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${cls}`}>{s}</span>
                  </div>
                );
              })}
            </div>
            <p data-testid="analysis-calorie-balance" className="mt-4 rounded-xl bg-emerald-950 text-white p-3 text-sm">
              Calorie balance: <b className="font-mono">{Math.round(targets.kcal - totals.kcal)} kcal</b> {targets.kcal >= totals.kcal ? "remaining" : "over target"} · Protein requirement {targets.protein} g/day
            </p>
          </Card>
          <Card>
            <Eyebrow>% of daily target</Eyebrow>
            <div className="h-64 mt-3"><ResponsiveContainer><BarChart data={chart}>
              <XAxis dataKey="name" fontSize={11} tickLine={false} axisLine={false} /><YAxis fontSize={11} width={32} tickLine={false} axisLine={false} />
              <Tooltip formatter={(v) => [`${v}%`, "of target"]} /><ReferenceLine y={100} stroke="#F97316" strokeDasharray="4 4" />
              <Bar dataKey="pct" fill="#087F5B" radius={[8, 8, 0, 0]} />
            </BarChart></ResponsiveContainer></div>
          </Card>
        </div>
        <p className="text-xs text-stone-500">Based only on the meals you logged today. This isn't a diagnosis: logged meals can't confirm a deficiency. For concerns, consult a doctor or registered dietitian.</p>
        {recs && (
          <div data-testid="recommendations" className="space-y-5">
            {recs.map((g) => (
              <Card key={g.gap}>
                <Eyebrow>{g.gap}</Eyebrow>
                <p className="text-sm text-stone-600 mt-1">{g.reason}</p>
                <div className="mt-4 grid md:grid-cols-3 gap-3">
                  {g.items.map(({ food, item, nutrition, meal }) => (
                    <div key={food.key} data-testid={`rec-${food.key}`} className="rounded-xl border border-stone-200 p-4 space-y-2">
                      <p className="font-semibold text-stone-900">{food.name}</p>
                      <p className="text-xs text-stone-500">Suggested: {item.quantity} {item.unit} ({item.units[item.unit]} g) · Best at {mealLabel(meal)}</p>
                      <p className="font-mono text-xs"><b>{Math.round(nutrition.kcal)} kcal</b> · <span className="text-orange-600">P {nutrition.protein}g</span> · <span className="text-cyan-700">C {nutrition.carbs}g</span> · <span className="text-yellow-700">F {nutrition.fat}g</span> · <span className="text-emerald-700">Fib {nutrition.fibre}g</span></p>
                      <AddToMealButton items={[item]} defaultMeal={meal} source="recommendation" reason={g.gap} testId={`rec-${food.key}-add`} onAdded={load} />
                    </div>
                  ))}
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
