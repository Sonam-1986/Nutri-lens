import { useEffect, useState } from "react";
import { CheckCircle2, Clock, ExternalLink, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AppLayout, Card, Eyebrow } from "@/components/AppLayout";
import { useAuth } from "@/context/AuthContext";
import { useProfile } from "@/context/ProfileContext";
import { insertRow, listOwn } from "@/lib/api";
import { ACTIVITIES, ROUTINES } from "@/lib/content";
import { GOALS, label } from "@/lib/targets";
import { plural } from "@/lib/utils";

const ActivityCard = ({ a, doneToday, onDone }) => (
  <div data-testid={`activity-${a.key}`} className="rounded-2xl border border-stone-200 bg-white p-5 space-y-3 shadow-sm">
    <div className="flex items-center justify-between">
      <span className="text-[11px] font-bold uppercase tracking-wider text-orange-600">{a.group}</span>
      <span className="text-xs text-stone-500 flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{a.min} min · {a.level}</span>
    </div>
    <p className="font-display text-lg font-bold text-stone-900">{a.title}</p>
    <ol className="list-decimal pl-5 text-sm text-stone-600 space-y-0.5">{a.steps.map((s) => <li key={s}>{s}</li>)}</ol>
    <p className="text-xs text-stone-500 flex gap-1.5"><ShieldAlert className="h-3.5 w-3.5 text-red-500 shrink-0 mt-0.5" />{a.safety}</p>
    <div className="flex items-center gap-2 pt-1">
      <Button data-testid={`activity-${a.key}-done`} size="sm" onClick={() => onDone(a)} disabled={doneToday} className="rounded-full bg-emerald-700 hover:bg-emerald-800">
        <CheckCircle2 className="h-4 w-4 mr-1" />{doneToday ? "Done today" : "Mark as done"}
      </Button>
      <a href={a.video} target="_blank" rel="noreferrer" data-testid={`activity-${a.key}-video`} className="text-xs font-semibold text-cyan-700 hover:underline flex items-center gap-1">Video guides <ExternalLink className="h-3 w-3" /></a>
    </div>
  </div>
);

export default function Wellness() {
  const { user } = useAuth();
  const { profile } = useProfile();
  const [done, setDone] = useState([]);
  const since = new Date(new Date().setHours(0, 0, 0, 0)).toISOString();
  useEffect(() => { listOwn("wellness_activities", { orderBy: "completed_at", from: since }).then(setDone).catch(() => setDone([])); }, [since]);

  const markDone = async (a) => {
    try {
      const row = await insertRow("wellness_activities", { user_id: user.id, activity_key: a.key, title: a.title, category: a.cat, duration_min: a.min });
      setDone([row, ...done]); toast.success("Activity logged");
    } catch (e) { toast.error(e.message); }
  };
  const isDone = (k) => done.some((d) => d.activity_key === k);
  const routine = (ROUTINES[profile?.fitness_goal] || ROUTINES.general_fitness).map((k) => ACTIVITIES.find((a) => a.key === k));

  return (
    <AppLayout title="Yoga & Meditation" subtitle="Simple daily movement, breathing and mindfulness">
      <div className="space-y-8">
        <Card className="bg-emerald-950 border-0 text-white">
          <p className="text-xs uppercase tracking-[0.18em] text-emerald-300 font-semibold">Your routine today · {label(GOALS, profile?.fitness_goal)}</p>
          <div data-testid="wellness-routine" className="mt-3 grid sm:grid-cols-3 gap-3">
            {routine.map((a) => (
              <div key={a.key} className={`rounded-xl p-3 ${isDone(a.key) ? "bg-lime-300 text-emerald-950" : "bg-white/10"}`}>
                <p className="font-semibold">{a.title}</p><p className="text-xs opacity-80">{a.min} min · {a.cat}</p>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-emerald-200">Completed today: {plural(done.length, "activity", "activities")} · {done.reduce((s, d) => s + d.duration_min, 0)} min</p>
        </Card>
        {["Yoga", "Meditation", "Fitness"].map((cat) => (
          <div key={cat} className="space-y-3">
            <Eyebrow>{cat}</Eyebrow>
            <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
              {ACTIVITIES.filter((a) => a.cat === cat).map((a) => <ActivityCard key={a.key} a={a} doneToday={isDone(a.key)} onDone={markDone} />)}
            </div>
          </div>
        ))}
        <p className="text-xs text-stone-500">Check with a doctor before starting new exercise if you have a medical condition, injury or are pregnant.</p>
      </div>
    </AppLayout>
  );
}
