import { useCallback, useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AppLayout, Card, Eyebrow } from "@/components/AppLayout";
import { DateNavigator } from "@/components/DateNavigator";
import { MealList } from "@/components/MealList";
import { AddMealDialog } from "@/components/AddMealDialog";
import { useAuth } from "@/context/AuthContext";
import { useProfile } from "@/context/ProfileContext";
import { deleteMeal, listMeals } from "@/lib/api";
import { MEAL_TYPES, NUTRIENTS } from "@/lib/nutrition";
import { mealTotals, targetsOf } from "@/lib/targets";

export default function Meals() {
  const { user } = useAuth();
  const { profile } = useProfile();
  const [date, setDate] = useState(new Date());
  const [meals, setMeals] = useState([]);
  const [open, setOpen] = useState(false);

  const load = useCallback(() => listMeals(date).then(setMeals).catch((e) => toast.error(e.message)), [date]);
  useEffect(() => { load(); }, [load]);

  const remove = async (m) => { try { await deleteMeal(m); toast.success("Meal deleted"); load(); } catch (e) { toast.error(e.message); } };
  const totals = mealTotals(meals);
  const targets = targetsOf(profile);
  const groups = [...MEAL_TYPES, ["snack", "Snack"]].map(([k, l]) => [l, meals.filter((m) => m.meal_type === k)]).filter(([, list]) => list.length);

  return (
    <AppLayout title="My Meals" subtitle="Type what you ate, search the food database, or scan a photo"
      action={<Button data-testid="meals-add-button" onClick={() => setOpen(true)} className="rounded-full bg-orange-500 hover:bg-orange-600 font-semibold"><Plus className="h-4 w-4 mr-1" />Add food</Button>}>
      <div className="space-y-6">
        <div className="max-w-sm"><DateNavigator date={date} onChange={setDate} /></div>
        <Card data-testid="meals-day-totals" className="bg-emerald-950 border-0 text-white">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-300">Day total vs target</p>
          <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-4">
            {NUTRIENTS.map((n) => (
              <div key={n.key}>
                <p data-testid={`meals-total-${n.key}`} className="font-mono text-xl font-bold">{Math.round(totals[n.key])}<span className="text-xs font-normal text-emerald-300"> / {targets[n.key]}</span></p>
                <p className="text-xs text-emerald-200">{n.label} ({n.unit}){["sugar", "sodium"].includes(n.key) ? " limit" : ""}</p>
              </div>
            ))}
          </div>
        </Card>
        {groups.length === 0 ? <MealList meals={[]} onDelete={remove} onAdd={() => setOpen(true)} /> : groups.map(([label, list]) => (
          <div key={label} className="space-y-3">
            <Eyebrow>{label}</Eyebrow>
            <MealList meals={list} onDelete={remove} onAdd={() => setOpen(true)} />
          </div>
        ))}
      </div>
      <AddMealDialog open={open} onOpenChange={setOpen} userId={user.id} date={date} onSaved={() => { toast.success("Meal saved"); load(); }} />
    </AppLayout>
  );
}
