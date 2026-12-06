import { useEffect, useState } from "react";
import { addDays, format, startOfDay } from "date-fns";
import { Bar, BarChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { listMealsRange } from "@/lib/api";
import { DASH } from "@/constants/testIds";

export const WeeklyChart = ({ date, goal, refreshKey }) => {
  const [data, setData] = useState([]);
  useEffect(() => {
    const end = addDays(startOfDay(date), 1);
    const start = addDays(end, -7);
    listMealsRange(start.toISOString(), end.toISOString()).then((rows) => {
      const days = Array.from({ length: 7 }, (_, i) => ({ day: addDays(start, i), kcal: 0 }));
      rows.forEach((r) => {
        const d = days.find((x) => format(x.day, "yyyy-MM-dd") === format(new Date(r.eaten_at), "yyyy-MM-dd"));
        if (d) d.kcal += Number(r.calories);
      });
      setData(days.map((d) => ({ label: format(d.day, "EEE"), kcal: Math.round(d.kcal) })));
    }).catch(() => setData([]));
  }, [date, refreshKey]);

  return (
    <section data-testid={DASH.weeklyChart} className="md:col-span-12 bg-white rounded-2xl p-6 border border-stone-200/80 shadow-sm">
      <p className="text-xs font-semibold tracking-[0.18em] uppercase text-stone-500">Last 7 days · calories</p>
      <div className="h-48 mt-4">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data}>
            <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={12} />
            <YAxis tickLine={false} axisLine={false} fontSize={12} width={40} />
            <Tooltip cursor={{ fill: "#DDF3E6" }} formatter={(v) => [`${v} kcal`, "Energy"]} />
            {goal > 0 && <ReferenceLine y={goal} stroke="#F97316" strokeDasharray="4 4" />}
            <Bar dataKey="kcal" fill="#087F5B" radius={[8, 8, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
};
