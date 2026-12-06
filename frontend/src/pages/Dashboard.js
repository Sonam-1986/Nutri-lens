import { useCallback, useEffect, useState } from "react";
import { Camera } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Navbar } from "@/components/Navbar";
import { MacroOverview } from "@/components/MacroOverview";
import { DateNavigator } from "@/components/DateNavigator";
import { MealList } from "@/components/MealList";
import { AddMealDialog } from "@/components/AddMealDialog";
import { WeeklyChart } from "@/components/WeeklyChart";
import { useAuth } from "@/context/AuthContext";
import { getProfile, listMeals, deleteMeal } from "@/lib/api";
import { DASH } from "@/constants/testIds";

const sum = (meals) =>
  meals.reduce((t, m) => Object.fromEntries(Object.keys(t).map((k) => [k, t[k] + Number(m[k] || 0)])),
    { calories: 0, protein: 0, carbs: 0, fat: 0, fibre: 0, sugar: 0, sodium: 0 });

export default function Dashboard() {
  const { user } = useAuth();
  const [date, setDate] = useState(new Date());
  const [profile, setProfile] = useState(null);
  const [meals, setMeals] = useState([]);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);

  const load = useCallback(async () => {
    try {
      setError("");
      const [p, m] = await Promise.all([getProfile(user.id), listMeals(date)]);
      setProfile(p);
      setMeals(m);
    } catch (e) {
      setError(e.message);
    }
  }, [user.id, date]);

  useEffect(() => { load(); }, [load]);

  const remove = async (meal) => {
    try {
      await deleteMeal(meal);
      toast.success("Meal deleted");
      load();
    } catch (e) {
      toast.error(e.message);
    }
  };

  const name = profile?.full_name?.split(" ")[0];
  return (
    <div className="min-h-screen bg-[#F7FAF7]">
      <Navbar onAddMeal={() => setOpen(true)} />
      <main data-testid={DASH.page} className="max-w-7xl mx-auto px-4 sm:px-8 py-8 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-stone-900">
            {name ? `Hello, ${name}` : "Your day in food"}
          </h1>
          <div className="w-full sm:w-80"><DateNavigator date={date} onChange={setDate} /></div>
        </div>
        {error && <p data-testid={DASH.loadError} className="rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-700">Could not load data from Supabase: {error}</p>}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          <MacroOverview totals={sum(meals)} profile={profile} />
          <section className="md:col-span-4 bg-orange-500 text-white rounded-2xl p-6 flex flex-col justify-between relative overflow-hidden min-h-[220px] shadow-lg nl-rise">
            <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-yellow-300/40 blur-2xl" />
            <Camera className="h-8 w-8 text-white relative" />
            <div className="relative">
              <p className="font-display text-2xl font-bold">Just type what you ate</p>
              <p className="text-sm text-orange-50 mt-1">"2 roti, 1 katori dal". NutriLens calculates the rest.</p>
              <Button data-testid={DASH.quickAdd} onClick={() => setOpen(true)} className="mt-4 rounded-full bg-white text-orange-600 hover:bg-orange-50 font-semibold">Log a meal</Button>
            </div>
          </section>
          <WeeklyChart date={date} goal={profile?.daily_calorie_goal} refreshKey={meals} />
          <section className="md:col-span-12">
            <p className="text-xs font-semibold tracking-[0.18em] uppercase text-stone-500 mb-3">Meals · {meals.length}</p>
            <MealList meals={meals} onDelete={remove} onAdd={() => setOpen(true)} />
          </section>
        </div>
      </main>
      <AddMealDialog open={open} onOpenChange={setOpen} userId={user.id} date={date} onSaved={() => { toast.success("Meal saved"); load(); }} />
    </div>
  );
}
