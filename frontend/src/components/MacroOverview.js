import { DASH } from "@/constants/testIds";

const MACROS = [
  { key: "protein", label: "Protein", bar: "bg-orange-500", tint: "bg-orange-50 border-orange-200", text: "text-orange-600" },
  { key: "carbs", label: "Carbs", bar: "bg-cyan-500", tint: "bg-cyan-50 border-cyan-200", text: "text-cyan-700" },
  { key: "fat", label: "Fat", bar: "bg-yellow-400", tint: "bg-yellow-50 border-yellow-200", text: "text-yellow-700" },
];
const MICROS = [["fibre", "Fibre", "g"], ["sugar", "Sugar", "g"], ["sodium", "Sodium", "mg"]];

const pct = (v, g) => (g > 0 ? Math.min(100, (v / g) * 100) : 0);
const fmt = (n) => Math.round(n * 10) / 10;

export const MacroOverview = ({ totals, profile }) => {
  const goal = profile?.daily_calorie_goal ?? 0;
  const remaining = Math.round(goal - totals.calories);
  return (
    <section className="md:col-span-8 bg-emerald-950 text-white rounded-2xl p-6 sm:p-8 shadow-lg nl-rise">
      <p className="text-xs font-semibold tracking-[0.18em] uppercase text-emerald-300">Today's intake</p>
      <div className="mt-3 flex flex-wrap items-end gap-x-4 gap-y-1">
        <span data-testid={DASH.caloriesConsumed} className="font-mono text-5xl font-bold">{Math.round(totals.calories)}</span>
        <span className="text-emerald-200 pb-2">/ <span data-testid={DASH.caloriesGoal}>{goal}</span> kcal</span>
        <span data-testid={DASH.caloriesRemaining} className={`ml-auto mb-2 rounded-full px-3 py-1 text-xs font-bold ${remaining >= 0 ? "bg-lime-300 text-emerald-950" : "bg-red-500 text-white"}`}>
          {remaining >= 0 ? `${remaining} kcal remaining` : `${-remaining} kcal over`}
        </span>
      </div>
      <div className="mt-4 h-3 rounded-full bg-white/15 overflow-hidden">
        <div className="h-full bg-lime-300 rounded-full transition-[width] duration-700" style={{ width: `${pct(totals.calories, goal)}%` }} />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6">
        {MACROS.map((m) => {
          const g = profile?.[`${m.key}_goal`] ?? 0;
          return (
            <div key={m.key} className={`rounded-xl border p-4 text-stone-900 ${m.tint}`}>
              <p className={`text-xs font-bold uppercase tracking-wider ${m.text}`}>{m.label}</p>
              <p className="mt-1 font-mono text-xl font-bold">
                <span data-testid={DASH.macroValue(m.key)}>{fmt(totals[m.key])}</span>
                <span className="text-sm font-normal text-stone-500"> / {g} g</span>
              </p>
              <div className="mt-2 h-1.5 rounded-full bg-white overflow-hidden">
                <div className={`h-full ${m.bar} rounded-full transition-[width] duration-700`} style={{ width: `${pct(totals[m.key], g)}%` }} />
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {MICROS.map(([k, label, unit]) => (
          <span key={k} className="rounded-full bg-white/10 px-3 py-1 text-xs">
            {label} <b data-testid={DASH.microValue(k)} className="font-mono">{k === "sodium" ? Math.round(totals[k]) : fmt(totals[k])}</b> {unit}
          </span>
        ))}
      </div>
    </section>
  );
};
