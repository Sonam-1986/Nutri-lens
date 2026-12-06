import { useEffect, useState } from "react";
import { format } from "date-fns";
import { CalendarDays, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AppLayout, Card, Eyebrow } from "@/components/AppLayout";
import { AddToMealButton } from "@/components/AddToMealButton";
import { useAuth } from "@/context/AuthContext";
import { useProfile } from "@/context/ProfileContext";
import { apiPost, insertRow, listOwn } from "@/lib/api";
import { MEAL_TYPES, itemNutrition, sumItems } from "@/lib/nutrition";
import { ageFrom, calcBmi, targetsOf } from "@/lib/targets";

export const contextOf = (profile) => ({
  targets: targetsOf(profile), diet_type: profile?.diet_type, restrictions: profile?.restrictions || [],
  other_allergies: profile?.other_allergies || null, fitness_goal: profile?.fitness_goal, age: ageFrom(profile?.date_of_birth),
  gender: profile?.gender, bmi: calcBmi(Number(profile?.height_cm), Number(profile?.weight_kg)),
});

const PlanView = ({ plan }) => {
  const all = Object.values(plan.meals).flat();
  const t = sumItems(all);
  return (
    <div data-testid="diet-plan-view" className="space-y-4">
      <Card className="bg-emerald-950 border-0 text-white">
        <p className="text-xs uppercase tracking-[0.18em] text-emerald-300 font-semibold">Plan total</p>
        <p data-testid="diet-plan-total" className="mt-1 font-mono text-lg">{Math.round(t.kcal)} kcal · P {Math.round(t.protein)}g · C {Math.round(t.carbs)}g · F {Math.round(t.fat)}g · Fibre {Math.round(t.fibre)}g</p>
      </Card>
      {MEAL_TYPES.map(([slot, l]) => plan.meals[slot]?.length > 0 && (
        <Card key={slot}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Eyebrow>{l} · {Math.round(sumItems(plan.meals[slot]).kcal)} kcal</Eyebrow>
            <AddToMealButton items={plan.meals[slot]} defaultMeal={slot} source="diet_plan" testId={`plan-${slot}-add`} />
          </div>
          <div className="mt-3 divide-y divide-stone-100">
            {plan.meals[slot].map((it) => {
              const n = itemNutrition(it);
              return (
                <div key={it.id} className="flex flex-wrap justify-between gap-2 py-2 text-sm">
                  <span className="font-medium">{it.quantity} {it.unit} · {it.name}</span>
                  {n && <span className="font-mono text-xs text-stone-600">{Math.round(n.kcal)} kcal · P {n.protein}g · C {n.carbs}g · F {n.fat}g</span>}
                </div>
              );
            })}
          </div>
        </Card>
      ))}
      {plan.notes?.length > 0 && <Card><Eyebrow>Tips</Eyebrow><ul className="mt-2 list-disc pl-5 text-sm text-stone-600 space-y-1">{plan.notes.map((n) => <li key={n}>{n}</li>)}</ul></Card>}
    </div>
  );
};

export default function DietPlan() {
  const { user } = useAuth();
  const { profile } = useProfile();
  const [plans, setPlans] = useState([]);
  const [current, setCurrent] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { listOwn("diet_plans", { limit: 20 }).then((p) => { setPlans(p); setCurrent(p[0] || null); }).catch(() => setPlans([])); }, []);

  const generate = async () => {
    setBusy(true);
    try {
      const ctx = contextOf(profile);
      const plan = await apiPost("/ai/diet-plan", ctx);
      const row = await insertRow("diet_plans", { user_id: user.id, plan, targets: ctx.targets });
      setPlans([row, ...plans]); setCurrent(row);
      toast.success("Diet chart created");
    } catch (e) { toast.error(e.response?.data?.detail || e.message); } finally { setBusy(false); }
  };

  return (
    <AppLayout title="My Diet Plan" subtitle="A one-day chart built from your targets, diet type and restrictions"
      action={<Button data-testid="generate-diet-plan-button" onClick={generate} disabled={busy || !profile} className="rounded-full bg-orange-500 hover:bg-orange-600 font-bold">
        {busy ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <CalendarDays className="h-4 w-4 mr-1" />}Generate diet chart</Button>}>
      <div className="grid lg:grid-cols-[1fr_240px] gap-6">
        {current ? <PlanView plan={current.plan} /> : <Card><p className="text-sm text-stone-600">No plan yet. Click <b>Generate diet chart</b>. Foods are chosen by AI from the NutriLens food database; nutrition values come from the database.</p></Card>}
        <Card className="h-fit">
          <Eyebrow>Previous plans</Eyebrow>
          <div className="mt-2 space-y-1">
            {plans.map((p) => (
              <button key={p.id} data-testid={`diet-plan-${p.id}`} onClick={() => setCurrent(p)} className={`w-full text-left rounded-lg px-3 py-2 text-sm ${current?.id === p.id ? "bg-emerald-50 text-emerald-800 font-semibold" : "hover:bg-stone-50"}`}>
                {format(new Date(p.created_at), "d MMM, h:mm a")}
              </button>
            ))}
          </div>
        </Card>
      </div>
    </AppLayout>
  );
}
