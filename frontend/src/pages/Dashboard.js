import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Droplets, Minus, Plus, Scale, Target, Trophy, Weight } from "lucide-react";
import { toast } from "sonner";
import { Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { AppLayout, Card, Eyebrow } from "@/components/AppLayout";
import { MacroOverview } from "@/components/MacroOverview";
import { DateNavigator } from "@/components/DateNavigator";
import { MealList } from "@/components/MealList";
import { AddMealDialog } from "@/components/AddMealDialog";
import { WeeklyChart } from "@/components/WeeklyChart";
import { WeeklyReport } from "@/components/WeeklyReport";
import { QuickTools } from "@/components/QuickTools";
import { useAuth } from "@/context/AuthContext";
import { useProfile } from "@/context/ProfileContext";
import { listMeals, deleteMeal, getWater, setWater, listOwn } from "@/lib/api";
import { bmiCategory, calcBmi, targetsOf } from "@/lib/targets";
import { DASH } from "@/constants/testIds";

const sum = (meals) =>
  meals.reduce((t, m) => Object.fromEntries(Object.keys(t).map((k) => [k, t[k] + Number(m[k] || 0)])),
    { calories: 0, protein: 0, carbs: 0, fat: 0, fibre: 0, sugar: 0, sodium: 0 });

const Stat = ({ icon: Icon, label, value, sub, testId, tone = "bg-white" }) => (
  <div className={`rounded-2xl border border-stone-200/80 shadow-sm p-4 ${tone}`}>
    <div className="flex items-center gap-2 text-stone-500"><Icon className="h-4 w-4" /><span className="text-xs font-semibold uppercase tracking-wider">{label}</span></div>
    <p data-testid={testId} className="mt-2 font-mono text-2xl font-bold text-stone-900">{value}</p>
    {sub && <p className="text-xs text-stone-500 mt-0.5">{sub}</p>}
  </div>
);

const WaterCard = ({ userId, date, goal }) => {
  const [glasses, setGlasses] = useState(0);
  useEffect(() => { getWater(userId, date).then(setGlasses).catch(() => setGlasses(0)); }, [userId, date]);
  const change = async (d) => {
    const next = Math.max(0, Math.min(40, glasses + d));
    setGlasses(next);
    try { await setWater(userId, date, next); } catch (e) { toast.error(e.message); }
  };
  return (
    <div className="rounded-2xl shadow-sm p-4 bg-cyan-500 text-white">
      <div className="flex items-center gap-2"><Droplets className="h-4 w-4" /><span className="text-xs font-semibold uppercase tracking-wider">Water</span></div>
      <div className="mt-2 flex items-center gap-2">
        <Button data-testid="water-minus-button" size="icon" variant="ghost" className="h-7 w-7 text-white hover:bg-white/20" onClick={() => change(-1)}><Minus className="h-4 w-4" /></Button>
        <p data-testid="water-glasses-value" className="font-mono text-2xl font-bold">{glasses}<span className="text-sm font-normal">/{goal}</span></p>
        <Button data-testid="water-plus-button" size="icon" variant="ghost" className="h-7 w-7 text-white hover:bg-white/20" onClick={() => change(1)}><Plus className="h-4 w-4" /></Button>
      </div>
      <p className="text-xs text-cyan-50">glasses (250 ml)</p>
    </div>
  );
};

const MacroPie = ({ totals }) => {
  const data = [
    { name: "Protein", value: Math.round(totals.protein * 4), color: "#F97316" },
    { name: "Carbs", value: Math.round(totals.carbs * 4), color: "#06B6D4" },
    { name: "Fat", value: Math.round(totals.fat * 9), color: "#FACC15" },
  ];
  const empty = data.every((d) => !d.value);
  return (
    <Card className="md:col-span-4" data-testid="dashboard-macro-pie">
      <Eyebrow>Energy split · kcal</Eyebrow>
      {empty ? <p className="mt-10 text-sm text-stone-500 text-center">Log a meal to see your macro split.</p> : (
        <div className="h-48"><ResponsiveContainer><PieChart>
          <Pie data={data} dataKey="value" nameKey="name" innerRadius={45} outerRadius={75} paddingAngle={3}>
            {data.map((d) => <Cell key={d.name} fill={d.color} />)}
          </Pie><Tooltip formatter={(v, n) => [`${v} kcal`, n]} />
        </PieChart></ResponsiveContainer></div>
      )}
      <div className="flex justify-center gap-4 text-xs">{data.map((d) => <span key={d.name} className="flex items-center gap-1"><i className="h-2 w-2 rounded-full" style={{ background: d.color }} />{d.name}</span>)}</div>
    </Card>
  );
};

const WeightChart = ({ records }) => (
  <Card className="md:col-span-6" data-testid="dashboard-weight-chart">
    <Eyebrow>Weight progress</Eyebrow>
    {records.length < 1 ? <p className="mt-8 text-sm text-stone-500">Save a BMI calculation to start tracking weight.</p> : (
      <div className="h-44 mt-3"><ResponsiveContainer><LineChart data={[...records].reverse().map((r) => ({ d: format(new Date(r.recorded_at), "d MMM"), kg: Number(r.weight_kg) }))}>
        <XAxis dataKey="d" fontSize={11} tickLine={false} axisLine={false} /><YAxis domain={["dataMin - 2", "dataMax + 2"]} fontSize={11} width={32} tickLine={false} axisLine={false} />
        <Tooltip formatter={(v) => [`${v} kg`, "Weight"]} /><Line type="monotone" dataKey="kg" stroke="#087F5B" strokeWidth={3} dot={{ r: 4 }} />
      </LineChart></ResponsiveContainer></div>
    )}
  </Card>
);

export default function Dashboard() {
  const { user } = useAuth();
  const { profile } = useProfile();
  const [date, setDate] = useState(new Date());
  const [meals, setMeals] = useState([]);
  const [weights, setWeights] = useState([]);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);

  const load = useCallback(async () => {
    try { setError(""); setMeals(await listMeals(date)); } catch (e) { setError(e.message); }
  }, [date]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { listOwn("bmi_records", { orderBy: "recorded_at", limit: 20 }).then(setWeights).catch(() => setWeights([])); }, []);

  const remove = async (meal) => {
    try { await deleteMeal(meal); toast.success("Meal deleted"); load(); } catch (e) { toast.error(e.message); }
  };

  const totals = sum(meals);
  const t = targetsOf(profile);
  const bmi = calcBmi(Number(profile?.height_cm), Number(profile?.weight_kg));
  const completion = Math.round(([["calories", t.kcal], ["protein", t.protein], ["fibre", t.fibre]]
    .reduce((s, [k, g]) => s + Math.min(1, totals[k] / (g || 1)), 0) / 3) * 100);
  const name = profile?.full_name?.split(" ")[0];

  return (
    <AppLayout title={name ? `Welcome back, ${name}` : "Welcome to NutriLens"} subtitle="Eat Smart. Live Healthy. Understand Your Nutrition."
      action={<div className="flex items-center gap-2"><QuickTools /><Button data-testid="nav-add-meal-button" onClick={() => setOpen(true)} className="rounded-full bg-orange-500 hover:bg-orange-600 font-semibold"><Plus className="h-4 w-4 mr-1" />Log meal</Button></div>}>
      <div data-testid={DASH.page} className="space-y-6">
        {profile && !profile.height_cm && (
          <Link to="/profile" data-testid="complete-profile-banner" className="block rounded-2xl bg-lime-300 text-emerald-950 p-4 font-semibold hover:bg-lime-200">
            Complete your profile to get personalised calorie and nutrient targets →
          </Link>
        )}
        {error && <p data-testid={DASH.loadError} className="rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-700">Could not load data from Supabase: {error}</p>}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <Stat icon={Scale} label="BMI" value={bmi ?? "--"} sub={bmiCategory(bmi) || "Add height & weight"} testId="dashboard-bmi-value" />
          <Stat icon={Weight} label="Weight" value={profile?.weight_kg ? `${Number(profile.weight_kg)} kg` : "--"} sub={profile?.target_weight_kg ? `Target ${Number(profile.target_weight_kg)} kg` : "No target set"} testId="dashboard-weight-value" />
          <Stat icon={Target} label="Calorie target" value={t.kcal} sub="kcal per day" testId="dashboard-calorie-target" />
          <Stat icon={Trophy} label="Goal completion" value={`${completion}%`} sub="energy, protein, fibre" testId="dashboard-goal-completion" tone="bg-lime-100" />
          <WaterCard userId={user.id} date={date} goal={profile?.water_goal_glasses ?? 8} />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          <MacroOverview totals={totals} profile={profile} />
          <MacroPie totals={totals} />
          <WeeklyChart date={date} goal={t.kcal} refreshKey={meals} />
          <WeeklyReport profile={profile} />
          <WeightChart records={weights} />
          <Card className="md:col-span-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <Eyebrow>Meals · {meals.length}</Eyebrow>
              <div className="w-72"><DateNavigator date={date} onChange={setDate} /></div>
            </div>
            <MealList meals={meals} onDelete={remove} onAdd={() => setOpen(true)} />
          </Card>
        </div>
      </div>
      <AddMealDialog open={open} onOpenChange={setOpen} userId={user.id} date={date} onSaved={() => { toast.success("Meal saved"); load(); }} />
    </AppLayout>
  );
}
