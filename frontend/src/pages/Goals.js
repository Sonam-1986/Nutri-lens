import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Navbar } from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/context/AuthContext";
import { getProfile, updateProfile } from "@/lib/api";
import { GOALS } from "@/constants/testIds";

const NUMS = [
  ["daily_calorie_goal", "Daily calories (kcal)", GOALS.caloriesInput],
  ["protein_goal", "Protein (g)", GOALS.proteinInput],
  ["carbs_goal", "Carbs (g)", GOALS.carbsInput],
  ["fat_goal", "Fat (g)", GOALS.fatInput],
];

export default function Goals() {
  const { user } = useAuth();
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getProfile(user.id).then(setForm).catch((e) => toast.error(e.message));
  }, [user.id]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const values = { full_name: form.full_name?.trim() || null, dietary_preference: form.dietary_preference?.trim() || null };
      NUMS.forEach(([k]) => (values[k] = parseInt(form[k], 10)));
      setForm(await updateProfile(user.id, values));
      toast.success("Goals saved");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7FAF7]">
      <Navbar />
      <main data-testid={GOALS.page} className="max-w-2xl mx-auto px-4 sm:px-8 py-10">
        <p className="text-xs font-semibold tracking-[0.18em] uppercase text-stone-500">Profile</p>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-stone-900 mt-2">Goals & preferences</h1>
        {!form ? <Loader2 className="mt-10 h-6 w-6 animate-spin text-stone-400" /> : (
          <form onSubmit={save} className="mt-8 bg-white rounded-2xl border border-stone-200/80 shadow-sm p-6 sm:p-8 space-y-6 nl-rise">
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="g-name">Display name</Label>
                <Input id="g-name" data-testid={GOALS.nameInput} maxLength={120} value={form.full_name || ""} onChange={set("full_name")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="g-diet">Dietary preference</Label>
                <Input id="g-diet" data-testid={GOALS.dietInput} maxLength={120} placeholder="e.g. vegetarian" value={form.dietary_preference || ""} onChange={set("dietary_preference")} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {NUMS.map(([k, label, tid]) => (
                <div key={k} className="space-y-1.5">
                  <Label htmlFor={`g-${k}`}>{label}</Label>
                  <Input id={`g-${k}`} data-testid={tid} type="number" min={k === "daily_calorie_goal" ? 500 : 0} required value={form[k]} onChange={set(k)} className="font-mono" />
                </div>
              ))}
            </div>
            <Button data-testid={GOALS.saveButton} type="submit" disabled={busy} className="rounded-full bg-emerald-700 hover:bg-emerald-800 px-8">
              {busy && <Loader2 className="h-4 w-4 animate-spin mr-2" />}Save goals
            </Button>
          </form>
        )}
      </main>
    </div>
  );
}
