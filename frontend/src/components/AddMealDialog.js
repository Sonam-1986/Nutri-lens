import { useState } from "react";
import { ImagePlus, Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { createMeal } from "@/lib/api";
import { MEAL_FORM } from "@/constants/testIds";

const TYPES = ["breakfast", "lunch", "dinner", "snack"];
const EMPTY = { name: "", meal_type: "lunch", calories: "", protein: "", carbs: "", fat: "", notes: "" };
const NUMS = [["calories", "Calories (kcal)"], ["protein", "Protein (g)"], ["carbs", "Carbs (g)"], ["fat", "Fat (g)"]];

const eatenAt = (date) => {
  const now = new Date();
  const d = new Date(date);
  d.setHours(now.getHours(), now.getMinutes(), now.getSeconds());
  return d.toISOString();
};

export const AddMealDialog = ({ open, onOpenChange, userId, date, onSaved }) => {
  const [form, setForm] = useState(EMPTY);
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const pickFile = (e) => {
    const f = e.target.files?.[0];
    if (f && f.size > 5 * 1024 * 1024) return setError("Photo must be under 5 MB.");
    setError("");
    setFile(f || null);
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const values = { ...form, name: form.name.trim(), notes: form.notes.trim() || null, eaten_at: eatenAt(date) };
      NUMS.forEach(([k]) => (values[k] = Number(form[k] || 0)));
      await createMeal(userId, values, file);
      setForm(EMPTY);
      setFile(null);
      onSaved();
      onOpenChange(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent data-testid={MEAL_FORM.dialog} className="max-w-lg rounded-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle className="font-display text-2xl">Log a meal</DialogTitle></DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <label className="block h-40 rounded-xl border-2 border-dashed border-stone-300 hover:border-emerald-600 transition-colors cursor-pointer overflow-hidden bg-stone-50">
            {file
              ? <img data-testid={MEAL_FORM.photoPreview} src={URL.createObjectURL(file)} alt="Preview" className="h-full w-full object-cover" />
              : <span className="h-full flex flex-col items-center justify-center text-stone-500 text-sm"><ImagePlus className="h-7 w-7 mb-2" />Add a food photo (optional)</span>}
            <input data-testid={MEAL_FORM.photoInput} type="file" accept="image/jpeg,image/png,image/webp,image/heic" className="sr-only" onChange={pickFile} />
          </label>
          <div className="grid grid-cols-[1fr_140px] gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="m-name">Meal name</Label>
              <Input id="m-name" data-testid={MEAL_FORM.nameInput} required maxLength={200} value={form.name} onChange={set("name")} placeholder="Grilled salmon salad" />
            </div>
            <div className="space-y-1.5">
              <Label>Type</Label>
              <Select value={form.meal_type} onValueChange={(v) => setForm({ ...form, meal_type: v })}>
                <SelectTrigger data-testid={MEAL_FORM.typeSelect}><SelectValue /></SelectTrigger>
                <SelectContent>
                  {TYPES.map((t) => <SelectItem key={t} value={t} data-testid={MEAL_FORM.typeOption(t)} className="capitalize">{t}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {NUMS.map(([k, label]) => (
              <div key={k} className="space-y-1.5">
                <Label htmlFor={`m-${k}`}>{label}</Label>
                <Input id={`m-${k}`} data-testid={MEAL_FORM[`${k}Input`]} type="number" min="0" step="0.1" required={k === "calories"} value={form[k]} onChange={set(k)} className="font-mono" />
              </div>
            ))}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="m-notes">Notes</Label>
            <Textarea id="m-notes" data-testid={MEAL_FORM.notesInput} maxLength={2000} value={form.notes} onChange={set("notes")} placeholder="Ingredients, portion size..." />
          </div>
          {error && <p data-testid={MEAL_FORM.error} className="text-sm text-red-600">{error}</p>}
          <Button data-testid={MEAL_FORM.saveButton} type="submit" disabled={busy} className="w-full h-11 rounded-full bg-emerald-700 hover:bg-emerald-800">
            {busy && <Loader2 className="h-4 w-4 animate-spin mr-2" />}Save meal
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
};
