import { useEffect, useMemo, useState } from "react";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AppLayout, Card, Eyebrow } from "@/components/AppLayout";
import { useAuth } from "@/context/AuthContext";
import { useProfile } from "@/context/ProfileContext";
import { savePreferences, updateProfile } from "@/lib/api";
import { ACTIVITY, DIETS, GOALS, RESTRICTIONS, ageFrom, computeTargets } from "@/lib/targets";

const PROFILE_FIELDS = ["full_name", "date_of_birth", "gender", "height_cm", "weight_kg", "target_weight_kg", "activity_level", "fitness_goal", "water_goal_glasses"];
const TARGET_LABELS = [["daily_calorie_goal", "Energy", "kcal"], ["protein_goal", "Protein", "g"], ["carbs_goal", "Carbs", "g"], ["fat_goal", "Fat", "g"], ["fibre_goal", "Fibre", "g"], ["sugar_limit", "Sugar limit", "g"], ["sodium_limit", "Sodium limit", "mg"]];

const Pick = ({ id, label, value, options, onChange }) => (
  <div className="space-y-1.5">
    <Label>{label}</Label>
    <Select value={value || ""} onValueChange={onChange}>
      <SelectTrigger data-testid={id}><SelectValue placeholder="Select" /></SelectTrigger>
      <SelectContent>{options.map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
    </Select>
  </div>
);

const Field = ({ id, label, ...p }) => (
  <div className="space-y-1.5"><Label htmlFor={id}>{label}</Label><Input id={id} data-testid={id} {...p} /></div>
);

export default function Profile() {
  const { user } = useAuth();
  const { profile, refresh, error } = useProfile();
  const [f, setF] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (profile && !f) setF({ ...profile }); }, [profile, f]);
  const targets = useMemo(() => (f ? computeTargets(f) : null), [f]);
  if (error && !f) return (
    <AppLayout title="My Profile">
      <Card data-testid="profile-load-error" className="space-y-3"><p className="text-sm text-red-700">Could not load your profile from Supabase: {error}</p>
        <Button data-testid="profile-retry-button" onClick={refresh} className="rounded-full bg-emerald-700">Try again</Button></Card>
    </AppLayout>
  );
  if (!f) return <AppLayout title="My Profile"><Loader2 className="h-6 w-6 animate-spin text-stone-400" /></AppLayout>;

  const set = (k) => (e) => setF({ ...f, [k]: e?.target ? e.target.value : e });
  const toggle = (r) => setF({ ...f, restrictions: f.restrictions.includes(r) ? f.restrictions.filter((x) => x !== r) : [...f.restrictions, r] });

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const values = Object.fromEntries(PROFILE_FIELDS.map((k) => [k, f[k] === "" ? null : f[k]]));
      await updateProfile(user.id, { ...values, ...(targets || {}) });
      await savePreferences(user.id, { diet_type: f.diet_type || null, restrictions: f.restrictions, other_allergies: f.other_allergies?.trim() || null });
      await refresh();
      toast.success("Profile saved");
    } catch (err) { toast.error(err.message); } finally { setBusy(false); }
  };

  const age = ageFrom(f.date_of_birth);
  return (
    <AppLayout title="My Profile" subtitle="Your details power every target and recommendation">
      <form onSubmit={save} className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card className="space-y-4">
            <Eyebrow>Personal details</Eyebrow>
            <div className="grid sm:grid-cols-2 gap-4">
              <Field id="profile-name-input" label="Full name" required maxLength={120} value={f.full_name || ""} onChange={set("full_name")} />
              <Field id="profile-dob-input" label={`Date of birth${age ? ` (age ${age})` : ""}`} type="date" required value={f.date_of_birth || ""} onChange={set("date_of_birth")} />
              <Pick id="profile-gender-select" label="Gender" value={f.gender} onChange={set("gender")} options={[["male", "Male"], ["female", "Female"], ["other", "Other"]]} />
              <Field id="profile-height-input" label="Height (cm)" type="number" min="50" max="260" step="0.1" required value={f.height_cm ?? ""} onChange={set("height_cm")} />
              <Field id="profile-weight-input" label="Weight (kg)" type="number" min="20" max="400" step="0.1" required value={f.weight_kg ?? ""} onChange={set("weight_kg")} />
              <Field id="profile-target-weight-input" label="Target weight (kg)" type="number" min="20" max="400" step="0.1" value={f.target_weight_kg ?? ""} onChange={set("target_weight_kg")} />
              <Pick id="profile-activity-select" label="Activity level" value={f.activity_level} onChange={set("activity_level")} options={ACTIVITY.map(([v, l]) => [v, l])} />
              <Pick id="profile-goal-select" label="Fitness goal" value={f.fitness_goal} onChange={set("fitness_goal")} options={GOALS} />
              <Field id="profile-water-input" label="Water goal (glasses/day)" type="number" min="1" max="30" value={f.water_goal_glasses ?? 8} onChange={set("water_goal_glasses")} />
            </div>
          </Card>
          <Card className="space-y-4">
            <Eyebrow>Dietary preference & restrictions</Eyebrow>
            <div className="flex flex-wrap gap-2">
              {DIETS.map(([v, l]) => (
                <button type="button" key={v} data-testid={`diet-${v}`} onClick={() => setF({ ...f, diet_type: v })}
                  className={`rounded-full px-4 py-2 text-sm font-semibold border transition-colors ${f.diet_type === v ? "bg-emerald-700 text-white border-emerald-700" : "bg-white text-stone-700 border-stone-300 hover:border-emerald-600"}`}>{l}</button>
              ))}
            </div>
            <div className="grid sm:grid-cols-3 gap-3">
              {RESTRICTIONS.map(([v, l]) => (
                <label key={v} className="flex items-center gap-2 text-sm text-stone-700">
                  <Checkbox data-testid={`restriction-${v}`} checked={f.restrictions.includes(v)} onCheckedChange={() => toggle(v)} />{l}
                </label>
              ))}
            </div>
            {f.restrictions.includes("other") && <Field id="profile-other-allergies-input" label="Other allergies" maxLength={300} value={f.other_allergies || ""} onChange={set("other_allergies")} />}
          </Card>
        </div>
        <Card className="h-fit space-y-4 bg-emerald-950 border-0 text-white">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-300">Your daily targets</p>
          {targets ? (
            <div data-testid="profile-targets" className="space-y-2">
              {TARGET_LABELS.map(([k, l, u]) => (
                <div key={k} className="flex justify-between border-b border-white/10 pb-1.5 text-sm"><span className="text-emerald-100">{l}</span><b data-testid={`profile-target-${k}`} className="font-mono">{targets[k]} {u}</b></div>
              ))}
              <p className="text-[11px] text-emerald-300 pt-1">Calculated with the Mifflin-St Jeor equation, your activity level and goal. These are general guidelines, not medical advice.</p>
            </div>
          ) : <p className="text-sm text-emerald-100">Fill in date of birth, gender, height and weight to calculate your targets.</p>}
          <Button data-testid="profile-save-button" type="submit" disabled={busy} className="w-full rounded-full bg-lime-300 text-emerald-950 hover:bg-lime-200 font-bold">
            {busy ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}Save profile
          </Button>
        </Card>
      </form>
    </AppLayout>
  );
}
