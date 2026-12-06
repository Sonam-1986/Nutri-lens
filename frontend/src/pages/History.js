import { useCallback, useEffect, useMemo, useState } from "react";
import { addDays, format, startOfDay } from "date-fns";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend } from "recharts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AppLayout, Card } from "@/components/AppLayout";
import { deleteMeal, deleteRow, listMealsBetween, listOwn, updateRow } from "@/lib/api";
import { MEAL_TYPES, mealLabel } from "@/lib/nutrition";
import { plural } from "@/lib/utils";

const RANGES = [["today", "Today", 1], ["7", "Last 7 Days", 7], ["30", "Last 30 Days", 30], ["custom", "Custom", 0]];
const TABLES = [
  ["bmi", "BMI & Weight", "bmi_records", "recorded_at", (r) => `BMI ${Number(r.bmi)} · ${r.category} · ${Number(r.weight_kg)} kg`],
  ["scans", "Image Analyses", "food_image_analyses", "created_at", (r) => `${plural(r.items?.length || 0, "food")} · ${Math.round(r.totals?.kcal || 0)} kcal`],
  ["plans", "Diet Plans", "diet_plans", "created_at", (r) => `Target ${r.targets?.kcal ?? "-"} kcal · ${plural(Object.values(r.plan?.meals || {}).flat().length, "item")}`],
  ["reports", "Health Reports", "wellness_reports", "created_at", (r) => `${(r.intake?.concerns || []).join(", ") || "Wellness report"}`],
  ["activities", "Wellness Activities", "wellness_activities", "completed_at", (r) => `${r.title} · ${r.duration_min} min`],
];

const Row = ({ date, text, onDelete, testId, children }) => (
  <div data-testid={testId} className="flex flex-wrap items-center gap-3 py-2.5 text-sm border-b border-stone-100">
    <span className="w-36 text-stone-500">{format(new Date(date), "d MMM yyyy, h:mm a")}</span>
    <span className="flex-1 min-w-[200px] text-stone-800">{text}</span>
    {children}
    <Button data-testid={`${testId}-delete`} size="icon" variant="ghost" className="h-8 w-8 text-stone-400 hover:text-red-600" onClick={onDelete}><Trash2 className="h-4 w-4" /></Button>
  </div>
);

const TableList = ({ table, col, render, range, id }) => {
  const [rows, setRows] = useState([]);
  const load = useCallback(() => listOwn(table, { orderBy: col, from: range[0], to: range[1] }).then(setRows).catch((e) => toast.error(e.message)), [table, col, range]);
  useEffect(() => { load(); }, [load]);
  if (!rows.length) return <p className="text-sm text-stone-500 py-6">No records in this period.</p>;
  return rows.map((r) => <Row key={r.id} testId={`history-${id}-${r.id}`} date={r[col]} text={render(r)} onDelete={async () => { await deleteRow(table, r.id); load(); }} />);
};

const MealsHistory = ({ range }) => {
  const [meals, setMeals] = useState([]);
  const load = useCallback(() => listMealsBetween(range[0], range[1]).then(setMeals).catch((e) => toast.error(e.message)), [range]);
  useEffect(() => { load(); }, [load]);
  const byDay = {};
  meals.forEach((m) => {
    const d = format(new Date(m.eaten_at), "d MMM");
    byDay[d] = byDay[d] || { d, kcal: 0, protein: 0, carbs: 0, fat: 0 };
    ["protein", "carbs", "fat"].forEach((k) => (byDay[d][k] += Math.round(Number(m[k]))));
    byDay[d].kcal += Math.round(Number(m.calories));
  });
  const chart = Object.values(byDay).reverse();
  return (
    <div className="space-y-4">
      {chart.length > 1 && (
        <div data-testid="history-nutrition-chart" className="h-56"><ResponsiveContainer><LineChart data={chart}>
          <XAxis dataKey="d" fontSize={11} tickLine={false} axisLine={false} /><YAxis yAxisId="k" fontSize={11} width={40} /><YAxis yAxisId="g" orientation="right" fontSize={11} width={32} />
          <Tooltip /><Legend />
          <Line yAxisId="k" dataKey="kcal" name="Calories" stroke="#087F5B" strokeWidth={3} />
          <Line yAxisId="g" dataKey="protein" name="Protein g" stroke="#F97316" strokeWidth={2} />
          <Line yAxisId="g" dataKey="carbs" name="Carbs g" stroke="#06B6D4" strokeWidth={2} />
          <Line yAxisId="g" dataKey="fat" name="Fat g" stroke="#EAB308" strokeWidth={2} />
        </LineChart></ResponsiveContainer></div>
      )}
      {!meals.length && <p className="text-sm text-stone-500 py-6">No meals in this period.</p>}
      {meals.map((m) => (
        <Row key={m.id} testId={`history-meal-${m.id}`} date={m.eaten_at} text={`${m.name} · ${Math.round(m.calories)} kcal · P ${Math.round(m.protein)}g · C ${Math.round(m.carbs)}g · F ${Math.round(m.fat)}g`}
          onDelete={async () => { await deleteMeal(m); load(); }}>
          <Select value={m.meal_type} onValueChange={async (v) => { try { await updateRow("meals", m.id, { meal_type: v }); load(); toast.success(`Moved to ${mealLabel(v)}`); } catch (e) { toast.error(e.message); } }}>
            <SelectTrigger data-testid={`history-meal-${m.id}-type`} className="h-8 w-36 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>{[...MEAL_TYPES, ["snack", "Snack"]].map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
          </Select>
        </Row>
      ))}
    </div>
  );
};

export default function History() {
  const [rangeKey, setRangeKey] = useState("7");
  const [custom, setCustom] = useState({ from: format(addDays(new Date(), -14), "yyyy-MM-dd"), to: format(new Date(), "yyyy-MM-dd") });
  const range = useMemo(() => {
    const end = addDays(startOfDay(new Date()), 1);
    const days = RANGES.find((r) => r[0] === rangeKey)[2];
    return rangeKey === "custom"
      ? [new Date(`${custom.from}T00:00`).toISOString(), addDays(new Date(`${custom.to}T00:00`), 1).toISOString()]
      : [addDays(end, -days).toISOString(), end.toISOString()];
  }, [rangeKey, custom.from, custom.to]);
  const stable = () => range;

  return (
    <AppLayout title="My History" subtitle="Every record you saved, straight from your Supabase account">
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          {RANGES.map(([k, l]) => (
            <button key={k} data-testid={`history-range-${k}`} onClick={() => setRangeKey(k)}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold border ${rangeKey === k ? "bg-emerald-700 text-white border-emerald-700" : "border-stone-300 text-stone-700"}`}>{l}</button>
          ))}
          {rangeKey === "custom" && (
            <div className="flex items-center gap-2">
              <Input data-testid="history-from-input" type="date" value={custom.from} onChange={(e) => setCustom({ ...custom, from: e.target.value })} className="h-9 w-40" />
              <span className="text-stone-400">to</span>
              <Input data-testid="history-to-input" type="date" value={custom.to} onChange={(e) => setCustom({ ...custom, to: e.target.value })} className="h-9 w-40" />
            </div>
          )}
        </div>
        <Tabs defaultValue="meals">
          <TabsList className="flex flex-wrap h-auto bg-stone-100">
            <TabsTrigger data-testid="history-tab-meals" value="meals">Meals & Nutrition</TabsTrigger>
            {TABLES.map(([id, l]) => <TabsTrigger key={id} data-testid={`history-tab-${id}`} value={id}>{l}</TabsTrigger>)}
          </TabsList>
          <TabsContent value="meals"><MealsHistory range={stable()} /></TabsContent>
          {TABLES.map(([id, , table, col, render]) => (
            <TabsContent key={id} value={id}><TableList id={id} table={table} col={col} render={render} range={stable()} /></TabsContent>
          ))}
        </Tabs>
      </Card>
    </AppLayout>
  );
}
