import { useState } from "react";
import { AlertTriangle, Loader2, Plus, RefreshCw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { analyzeMeal, itemGrams, itemNutrition, round1 } from "@/lib/nutrition";
import { MEAL_FORM } from "@/constants/testIds";

const ItemRow = ({ item, onChange, onReplace, onRemove }) => {
  const [name, setName] = useState(item.name);
  const [busy, setBusy] = useState(false);
  const n = itemNutrition(item);
  const recheck = async () => {
    setBusy(true);
    try { onReplace(await analyzeMeal(`${item.quantity} ${item.unit} ${name}`)); } finally { setBusy(false); }
  };
  return (
    <div data-testid={MEAL_FORM.itemRow(item.id)} className={`rounded-xl border p-3 space-y-2 ${item.found ? "bg-white border-stone-200" : "bg-red-50 border-red-200"}`}>
      <div className="flex flex-wrap items-center gap-2">
        <Input data-testid={MEAL_FORM.itemName(item.id)} value={name} onChange={(e) => setName(e.target.value)} className="h-9 flex-1 min-w-[160px] font-semibold" />
        {name !== item.name && (
          <Button data-testid={MEAL_FORM.itemRecheck(item.id)} type="button" size="sm" variant="outline" onClick={recheck} disabled={busy} className="h-9">
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}<span className="ml-1">Recheck</span>
          </Button>
        )}
        <Input data-testid={MEAL_FORM.itemQty(item.id)} type="number" min="0.25" step="0.25" value={item.quantity}
          onChange={(e) => onChange({ ...item, quantity: e.target.value, portion_estimated: false })}
          className={`h-9 w-20 font-mono ${item.portion_estimated ? "border-amber-400 ring-2 ring-amber-200" : ""}`} />
        <Select value={item.unit} onValueChange={(u) => onChange({ ...item, unit: u, portion_estimated: false })}>
          <SelectTrigger data-testid={MEAL_FORM.itemUnit(item.id)} className="h-9 w-40"><SelectValue /></SelectTrigger>
          <SelectContent>
            {Object.entries(item.units).map(([u, g]) => <SelectItem key={u} value={u}>{u === "g" ? "grams" : `${u} (${g} g)`}</SelectItem>)}
          </SelectContent>
        </Select>
        <Button data-testid={MEAL_FORM.itemRemove(item.id)} type="button" size="icon" variant="ghost" onClick={onRemove} className="h-9 w-9 text-stone-400 hover:text-red-600" aria-label="Remove item"><X className="h-4 w-4" /></Button>
      </div>
      {item.portion_estimated && (
        <p data-testid={MEAL_FORM.itemEstimated(item.id)} className="text-xs font-semibold text-amber-700">Estimated serving: no portion given, so 1 {item.unit} is assumed. Adjust the quantity if needed.</p>
      )}
      {n ? (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono text-stone-600">
          <span data-testid={MEAL_FORM.itemKcal(item.id)} className="font-bold text-stone-900">{Math.round(n.kcal)} kcal</span>
          <span className="text-orange-600">P {n.protein}g</span><span className="text-cyan-700">C {n.carbs}g</span>
          <span className="text-yellow-600">F {n.fat}g</span><span className="text-emerald-700">Fib {n.fibre}g</span>
          <span className="text-pink-600">Sug {n.sugar}g</span><span className="text-indigo-600">Na {Math.round(n.sodium)}mg</span>
          <span className="text-stone-400">≈ {round1(itemGrams(item))} g{item.grams_estimated ? " (est. weight)" : ""}</span>
        </div>
      ) : (
        <p data-testid={MEAL_FORM.itemUnavailable(item.id)} className="flex items-center gap-1.5 text-xs font-semibold text-red-700">
          <AlertTriangle className="h-3.5 w-3.5" /> Nutrition estimate unavailable for this food. Try a more common name, or remove it.
        </p>
      )}
      {item.source && <p className="text-[11px] text-stone-400">Source: {item.source}{item.matched_name ? ` · matched "${item.matched_name}"` : ""}</p>}
    </div>
  );
};

export const NutritionItemsEditor = ({ items, setItems }) => {
  const [extra, setExtra] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const replace = (id, list) => setItems(items.flatMap((i) => (i.id === id ? list : [i])));
  const add = async () => {
    if (!extra.trim()) return;
    setBusy(true); setErr("");
    try {
      const found = await analyzeMeal(extra.trim());
      if (!found.length) setErr("No food recognised in that text.");
      setItems([...items, ...found]);
      setExtra("");
    } catch (e) { setErr(e.response?.data?.detail || e.message); } finally { setBusy(false); }
  };
  return (
    <div className="space-y-2">
      {items.map((it) => (
        <ItemRow key={it.id} item={it} onChange={(v) => replace(it.id, [v])} onReplace={(list) => replace(it.id, list)} onRemove={() => replace(it.id, [])} />
      ))}
      <div className="flex gap-2">
        <Input data-testid={MEAL_FORM.addItemInput} value={extra} onChange={(e) => setExtra(e.target.value)} placeholder="Add another food, e.g. 1 katori curd"
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }} className="h-9" />
        <Button data-testid={MEAL_FORM.addItemButton} type="button" variant="outline" onClick={add} disabled={busy} className="h-9">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}<span className="ml-1">Add</span>
        </Button>
      </div>
      {err && <p className="text-xs text-red-600">{err}</p>}
    </div>
  );
};
