import { useState } from "react";
import { Calculator, ImagePlus, Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { NutritionItemsEditor } from "@/components/NutritionItemsEditor";
import { createMeal } from "@/lib/api";
import { analyzeMeal, sumItems, toMealRecord, NUTRIENTS, MEAL_TYPES } from "@/lib/nutrition";
import { FoodSearch } from "@/components/FoodSearch";
import { MEAL_FORM } from "@/constants/testIds";

const eatenAt = (date) => {
  const now = new Date();
  const d = new Date(date);
  d.setHours(now.getHours(), now.getMinutes(), now.getSeconds());
  return d.toISOString();
};

export const Totals = ({ items }) => {
  const t = sumItems(items);
  return (
    <div data-testid={MEAL_FORM.totals} className="rounded-xl bg-emerald-950 text-white p-4">
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-300">Meal total</p>
      <div className="mt-2 grid grid-cols-4 sm:grid-cols-7 gap-3">
        {NUTRIENTS.map((n) => (
          <div key={n.key}>
            <p data-testid={MEAL_FORM.total(n.key)} className="font-mono text-lg font-bold">{n.key === "kcal" || n.key === "sodium" ? Math.round(t[n.key]) : t[n.key]}</p>
            <p className="text-[11px] text-emerald-200">{n.label} ({n.unit})</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export const AddMealDialog = ({ open, onOpenChange, userId, date, onSaved }) => {
  const [text, setText] = useState("");
  const [mealType, setMealType] = useState("lunch");
  const [items, setItems] = useState(null);
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");

  const reset = () => { setText(""); setItems(null); setFile(null); setError(""); };
  const changeOpen = (o) => { if (!o) reset(); onOpenChange(o); };

  const calculate = async () => {
    if (!text.trim()) return setError("Describe what you ate first.");
    setBusy("calc"); setError("");
    try {
      const res = await analyzeMeal(text.trim());
      if (!res.length) setError("No food recognised. Try e.g. \"2 roti and 1 katori dal\".");
      setItems(res);
    } catch (e) {
      setError(e.response?.data?.detail || e.message);
    } finally { setBusy(""); }
  };

  const save = async () => {
    setBusy("save"); setError("");
    try {
      await createMeal(userId, { ...toMealRecord(items), meal_type: mealType, entry_source: "manual", notes: text.trim().slice(0, 2000) || null, eaten_at: eatenAt(date) }, file);
      reset();
      onSaved();
      onOpenChange(false);
    } catch (e) { setError(e.message); } finally { setBusy(""); }
  };

  const pickFile = (e) => {
    const f = e.target.files?.[0];
    if (f && f.size > 5 * 1024 * 1024) return setError("Photo must be under 5 MB.");
    setFile(f || null);
  };

  const foundCount = items?.filter((i) => i.found).length ?? 0;
  const missing = (items?.length ?? 0) - foundCount;

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogContent data-testid={MEAL_FORM.dialog} className="max-w-3xl rounded-2xl max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">Log a meal</DialogTitle>
          <DialogDescription>Describe what you ate and how much. NutriLens works out the nutrition for you.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid sm:grid-cols-[1fr_150px] gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="m-text">What did you eat?</Label>
              <Textarea id="m-text" data-testid={MEAL_FORM.mealText} rows={2} maxLength={600} value={text} onChange={(e) => setText(e.target.value)}
                placeholder="2 boiled eggs and 2 slices of brown bread" className="text-base" />
            </div>
            <div className="space-y-1.5">
              <Label>Meal</Label>
              <Select value={mealType} onValueChange={setMealType}>
                <SelectTrigger data-testid={MEAL_FORM.typeSelect}><SelectValue /></SelectTrigger>
                <SelectContent>
                  {MEAL_TYPES.map(([t, l]) => <SelectItem key={t} value={t} data-testid={MEAL_FORM.typeOption(t)}>{l}</SelectItem>)}
                </SelectContent>
              </Select>
              <label className="flex items-center gap-2 text-xs text-stone-600 cursor-pointer hover:text-emerald-700 pt-1">
                <ImagePlus className="h-4 w-4" />{file ? <span data-testid={MEAL_FORM.photoPreview} className="truncate">{file.name}</span> : "Add photo"}
                <input data-testid={MEAL_FORM.photoInput} type="file" accept="image/jpeg,image/png,image/webp,image/heic" className="sr-only" onChange={pickFile} />
              </label>
            </div>
          </div>
          <Button data-testid={MEAL_FORM.calculateButton} type="button" onClick={calculate} disabled={!!busy} className="rounded-full bg-orange-500 hover:bg-orange-600 text-white font-semibold">
            {busy === "calc" ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Calculator className="h-4 w-4 mr-2" />}Calculate Nutrition
          </Button>
          <div className="space-y-1.5">
            <p className="text-xs text-stone-500">Or pick foods directly from the NutriLens food database:</p>
            <FoodSearch onPick={(it) => setItems([...(items || []), it])} />
          </div>

          {items?.length > 0 && (
            <>
              <NutritionItemsEditor items={items} setItems={setItems} />
              <Totals items={items} />
              {missing > 0 && <p className="text-xs font-semibold text-red-700">{missing === 1 ? "1 item has" : `${missing} items have`} no nutrition data and {missing === 1 ? "is" : "are"} not counted in the total.</p>}
            </>
          )}
          {error && <p data-testid={MEAL_FORM.error} className="text-sm text-red-600">{error}</p>}
          {items?.length > 0 && (
            <Button data-testid={MEAL_FORM.addToMealButton} type="button" onClick={save} disabled={!!busy || !foundCount} className="w-full h-11 rounded-full bg-emerald-700 hover:bg-emerald-800 font-semibold">
              {busy === "save" && <Loader2 className="h-4 w-4 animate-spin mr-2" />}Add to My Meal
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
