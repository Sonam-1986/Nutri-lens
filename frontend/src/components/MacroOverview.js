import { DASH } from "@/constants/testIds";

const MACROS = [
  { key: "protein", label: "Protein", bar: "bg-amber-600", tint: "bg-amber-50 border-amber-200", text: "text-amber-700" },
  { key: "carbs", label: "Carbs", bar: "bg-teal-600", tint: "bg-teal-50 border-teal-200", text: "text-teal-700" },
  { key: "fat", label: "Fat", bar: "bg-lime-600", tint: "bg-lime-50 border-lime-200", text: "text-lime-800" },
];

const pct = (v, g) => (g > 0 ? Math.min(100, (v / g) * 100) : 0);
const fmt = (n) => Math.round(n * 10) / 10;

export const MacroOverview = ({ totals, profile }) => {
  const goal = profile?.daily_calorie_goal ?? 0;
  const remaining = Math.round(goal - totals.calories);
  return (
    <section className="md:col-span-8 bg-white rounded-2xl p-6 sm:p-8 border border-stone-200/80 shadow-sm nl-rise">
      <p className="text-xs font-semibold tracking-[0.18em] uppercase text-stone-500">Today's intake</p>
      <div className="mt-3 flex flex-wrap items-end gap-x-4 gap-y-1">
        <span data-testid={DASH.caloriesConsumed} className="font-mono text-5xl font-bold text-stone-900">{Math.round(totals.calories)}</span>
        <span className="text-stone-500 pb-2">/ <span data-testid={DASH.caloriesGoal}>{goal}</span> kcal</span>
        <span data-testid={DASH.caloriesRemaining} className={`ml-auto mb-2 rounded-full px-3 py-1 text-xs font-semibold ${remaining >= 0 ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"}`}>
          {remaining >= 0 ? `${remaining} kcal remaining` : `${-remaining} kcal over`}
        </span>
      </div>
      <div className="mt-4 h-2.5 rounded-full bg-stone-100 overflow-hidden">
        <div className="h-full bg-stone-900 rounded-full transition-[width] duration-700" style={{ width: `${pct(totals.calories, goal)}%` }} />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6">
        {MACROS.map((m) => {
          const g = profile?.[`${m.key}_goal`] ?? 0;
          return (
            <div key={m.key} className={`rounded-xl border p-4 ${m.tint}`}>
              <p className={`text-xs font-semibold uppercase tracking-wider ${m.text}`}>{m.label}</p>
              <p className="mt-1 font-mono text-xl font-bold text-stone-900">
                <span data-testid={DASH.macroValue(m.key)}>{fmt(totals[m.key])}</span>
                <span className="text-sm font-normal text-stone-500"> / {g} g</span>
              </p>
              <div className="mt-2 h-1.5 rounded-full bg-white/70 overflow-hidden">
                <div className={`h-full ${m.bar} rounded-full transition-[width] duration-700`} style={{ width: `${pct(totals[m.key], g)}%` }} />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
