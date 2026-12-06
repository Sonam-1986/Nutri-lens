import { useEffect, useState } from "react";
import { format } from "date-fns";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AppLayout, Card, Eyebrow } from "@/components/AppLayout";
import { useAuth } from "@/context/AuthContext";
import { useProfile } from "@/context/ProfileContext";
import { deleteRow, insertRow, listOwn, updateProfile } from "@/lib/api";
import { ageFrom, bmiCategory, calcBmi, healthyRange } from "@/lib/targets";

const BANDS = [["Underweight", 18.5, "bg-cyan-400"], ["Normal", 25, "bg-emerald-500"], ["Overweight", 30, "bg-yellow-400"], ["Obesity", 40, "bg-red-500"]];

const Indicator = ({ bmi }) => {
  const pos = Math.min(100, Math.max(0, ((bmi - 12) / (40 - 12)) * 100));
  return (
    <div className="mt-4">
      <div className="relative flex h-3 rounded-full overflow-hidden">
        {BANDS.map(([l, max, c], i) => <div key={l} className={c} style={{ width: `${((max - (i ? BANDS[i - 1][1] : 12)) / 28) * 100}%` }} />)}
      </div>
      <div className="relative h-4"><div className="absolute -top-4 h-5 w-1.5 rounded bg-stone-900" style={{ left: `${pos}%` }} /></div>
      <div className="flex justify-between text-[11px] text-stone-500">{BANDS.map(([l]) => <span key={l}>{l}</span>)}</div>
    </div>
  );
};

export default function BMI() {
  const { user } = useAuth();
  const { profile, refresh } = useProfile();
  const [f, setF] = useState({ height: "", weight: "", age: "", gender: "" });
  const [records, setRecords] = useState([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (profile) setF((x) => ({ height: x.height || profile.height_cm || "", weight: x.weight || profile.weight_kg || "", age: x.age || ageFrom(profile.date_of_birth) || "", gender: x.gender || profile.gender || "" }));
  }, [profile]);
  const load = () => listOwn("bmi_records", { orderBy: "recorded_at" }).then(setRecords).catch((e) => toast.error(e.message));
  useEffect(() => { load(); }, []);

  const bmi = calcBmi(Number(f.height), Number(f.weight));
  const range = healthyRange(Number(f.height));
  const save = async () => {
    setBusy(true);
    try {
      await insertRow("bmi_records", { user_id: user.id, height_cm: Number(f.height), weight_kg: Number(f.weight), age: f.age ? Number(f.age) : null, gender: f.gender || null, bmi, category: bmiCategory(bmi) });
      await updateProfile(user.id, { height_cm: Number(f.height), weight_kg: Number(f.weight) });
      await refresh();
      toast.success("BMI saved to your history");
      load();
    } catch (e) { toast.error(e.message); } finally { setBusy(false); }
  };
  const set = (k) => (e) => setF({ ...f, [k]: e?.target ? e.target.value : e });

  return (
    <AppLayout title="BMI Calculator" subtitle="BMI = weight (kg) ÷ height (m)²">
      <div className="grid lg:grid-cols-2 gap-6">
        <Card className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5"><Label>Height (cm)</Label><Input data-testid="bmi-height-input" type="number" min="50" max="260" value={f.height} onChange={set("height")} /></div>
            <div className="space-y-1.5"><Label>Weight (kg)</Label><Input data-testid="bmi-weight-input" type="number" min="20" max="400" value={f.weight} onChange={set("weight")} /></div>
            <div className="space-y-1.5"><Label>Age</Label><Input data-testid="bmi-age-input" type="number" min="2" max="120" value={f.age} onChange={set("age")} /></div>
            <div className="space-y-1.5"><Label>Gender</Label>
              <Select value={f.gender} onValueChange={set("gender")}><SelectTrigger data-testid="bmi-gender-select"><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent><SelectItem value="male">Male</SelectItem><SelectItem value="female">Female</SelectItem><SelectItem value="other">Other</SelectItem></SelectContent></Select>
            </div>
          </div>
          {bmi ? (
            <div className="rounded-2xl bg-emerald-950 text-white p-5">
              <p className="text-xs uppercase tracking-[0.18em] text-emerald-300 font-semibold">Your BMI</p>
              <p className="mt-1 flex items-end gap-3"><span data-testid="bmi-result" className="font-mono text-5xl font-bold">{bmi}</span>
                <span data-testid="bmi-category" className="mb-2 rounded-full bg-lime-300 text-emerald-950 px-3 py-1 text-xs font-bold">{bmiCategory(bmi)}</span></p>
              {range && <p className="text-sm text-emerald-100 mt-2">Healthy weight for your height: <b>{range[0]}–{range[1]} kg</b> (BMI 18.5–24.9)</p>}
            </div>
          ) : <p className="text-sm text-stone-500">Enter height and weight to calculate.</p>}
          {bmi && <Indicator bmi={bmi} />}
          <Button data-testid="bmi-save-button" onClick={save} disabled={!bmi || busy} className="rounded-full bg-orange-500 hover:bg-orange-600 font-semibold">
            {busy && <Loader2 className="h-4 w-4 animate-spin mr-2" />}Save to history
          </Button>
          <p className="text-xs text-stone-500">BMI is a screening measure, not a medical diagnosis. It does not account for muscle mass, age-related changes or body composition. Talk to a doctor about your individual health.</p>
        </Card>
        <Card>
          <Eyebrow>BMI & weight history</Eyebrow>
          <div data-testid="bmi-history" className="mt-3 divide-y divide-stone-100">
            {records.length === 0 && <p className="text-sm text-stone-500 py-4">No saved calculations yet.</p>}
            {records.map((r) => (
              <div key={r.id} className="flex items-center justify-between py-2.5 text-sm">
                <span className="text-stone-500 w-28">{format(new Date(r.recorded_at), "d MMM yyyy")}</span>
                <span className="font-mono font-bold">{Number(r.bmi)}</span><span className="text-stone-600">{r.category}</span>
                <span className="font-mono">{Number(r.weight_kg)} kg</span>
                <Button data-testid={`bmi-delete-${r.id}`} size="icon" variant="ghost" className="h-8 w-8 text-stone-400 hover:text-red-600"
                  onClick={async () => { await deleteRow("bmi_records", r.id); load(); }}><Trash2 className="h-4 w-4" /></Button>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </AppLayout>
  );
}
