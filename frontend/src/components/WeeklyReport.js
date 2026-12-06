import { useEffect, useState } from "react";
import { CalendarCheck } from "lucide-react";
import { Bar, BarChart, Legend, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card } from "@/components/AppLayout";
import { listMealsBetween } from "@/lib/api";
import { targetsOf } from "@/lib/targets";
import { plural } from "@/lib/utils";

const IST = 330 * 60000;
const DAY = 86400000;
const fmt = (ms) => new Date(ms).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });

// Weeks run Mon-Sun (India time); a week's report is released on Sunday 8 PM IST
export function reportWeek(now = new Date()) {
  const ist = new Date(now.getTime() + IST);
  const dow = ist.getUTCDay();
  const monday = Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate() - ((dow + 6) % 7));
  const start = dow === 0 && ist.getUTCHours() >= 20 ? monday : monday - 7 * DAY;
  return { startIst: start, from: new Date(start - IST), to: new Date(start - IST + 7 * DAY) };
}

const METRICS = [
  ["kcal", "calories", "Calories", "kcal", "#087F5B", (r) => r >= 0.9 && r <= 1.1],
  ["protein", "protein", "Protein", "g", "#F97316", (r) => r >= 0.9],
  ["fibre", "fibre", "Fibre", "g", "#06B6D4", (r) => r >= 0.9],
];

export const WeeklyReport = ({ profile }) => {
  const [meals, setMeals] = useState(null);
  const week = reportWeek();
  const fromIso = week.from.toISOString();
  useEffect(() => {
    listMealsBetween(fromIso, new Date(new Date(fromIso).getTime() + 7 * DAY).toISOString()).then(setMeals).catch(() => setMeals([]));
  }, [fromIso]);

  const t = targetsOf(profile);
  const days = Array.from({ length: 7 }, (_, i) => ({ ms: week.startIst + i * DAY, kcal: 0, protein: 0, fibre: 0, n: 0 }));
  (meals || []).forEach((m) => {
    const d = days[Math.floor((new Date(m.eaten_at).getTime() + IST - week.startIst) / DAY)];
    if (!d) return;
    d.kcal += Number(m.calories); d.protein += Number(m.protein); d.fibre += Number(m.fibre || 0); d.n += 1;
  });
  const logged = days.filter((d) => d.n);
  const chart = days.map((d) => ({ day: new Date(d.ms).toLocaleDateString("en-IN", { weekday: "short", timeZone: "UTC" }),
    ...Object.fromEntries(METRICS.map(([k, , l]) => [l, d.n ? Math.round((d[k] / (t[k] || 1)) * 100) : 0])) }));

  return (
    <Card data-testid="weekly-report" className="md:col-span-12">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2"><CalendarCheck className="h-5 w-5 text-emerald-700" />
          <p className="font-display text-lg font-bold text-stone-900">Weekly report · <span data-testid="weekly-report-range">{fmt(week.startIst)} – {fmt(week.startIst + 6 * DAY)}</span></p></div>
        <p className="text-xs text-stone-500">New report every Sunday, 8 PM India time</p>
      </div>
      {meals === null ? <p className="mt-4 text-sm text-stone-500">Loading...</p> : !logged.length ? (
        <p data-testid="weekly-report-empty" className="mt-4 text-sm text-stone-500">No meals were logged this week, so there's nothing to summarise yet.</p>
      ) : (
        <div className="mt-4 grid lg:grid-cols-[1fr_1.3fr] gap-6">
          <div className="space-y-3">
            {METRICS.map(([k, , l, u, color, met]) => {
              const avg = logged.reduce((s, d) => s + d[k], 0) / logged.length;
              const hit = logged.filter((d) => met(d[k] / (t[k] || 1))).length;
              return (
                <div key={k} data-testid={`weekly-${k}`} className="rounded-xl border border-stone-200 p-3">
                  <div className="flex justify-between text-sm"><b style={{ color }}>{l}</b><span className="text-stone-500">target {t[k]} {u}/day</span></div>
                  <p className="font-mono text-xl font-bold text-stone-900"><span data-testid={`weekly-${k}-avg`}>{Math.round(avg)}</span> {u}<span className="text-sm font-normal text-stone-500"> avg/day · {Math.round((avg / (t[k] || 1)) * 100)}%</span></p>
                  <p className="text-xs text-stone-600"><span data-testid={`weekly-${k}-days`}>{hit}</span> of {plural(logged.length, "logged day")} on target</p>
                </div>
              );
            })}
            <p className="text-xs text-stone-500">Based on {plural(logged.length, "day")} with logged meals. Days with no logs are not counted.</p>
          </div>
          <div className="h-64"><ResponsiveContainer><BarChart data={chart}>
            <XAxis dataKey="day" fontSize={11} tickLine={false} axisLine={false} /><YAxis fontSize={11} width={34} tickLine={false} axisLine={false} unit="%" />
            <Tooltip formatter={(v, n) => [`${v}% of target`, n]} /><Legend /><ReferenceLine y={100} stroke="#F97316" strokeDasharray="4 4" />
            {METRICS.map(([, , l, , color]) => <Bar key={l} dataKey={l} fill={color} radius={[4, 4, 0, 0]} />)}
          </BarChart></ResponsiveContainer></div>
        </div>
      )}
    </Card>
  );
};
