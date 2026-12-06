import { useState } from "react";
import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/context/AuthContext";
import { createMeal, insertRow } from "@/lib/api";
import { MEAL_TYPES, toMealRecord } from "@/lib/nutrition";

export const AddToMealButton = ({ items, defaultMeal = "lunch", source = "manual", reason, testId = "add-to-my-meal", onAdded }) => {
  const { user } = useAuth();
  const [meal, setMeal] = useState(defaultMeal);
  const [busy, setBusy] = useState(false);
  const add = async () => {
    setBusy(true);
    try {
      const saved = await createMeal(user.id, { ...toMealRecord(items), meal_type: meal, entry_source: source, eaten_at: new Date().toISOString() });
      if (source === "recommendation") {
        await insertRow("diet_recommendations", { user_id: user.id, food_item_key: items[0].key, reason, meal_id: saved.id });
      }
      toast.success(`Added to ${MEAL_TYPES.find((m) => m[0] === meal)?.[1]}`);
      onAdded?.(saved);
    } catch (e) {
      toast.error(e.message);
    } finally { setBusy(false); }
  };
  return (
    <div className="flex items-center gap-2">
      <Select value={meal} onValueChange={setMeal}>
        <SelectTrigger data-testid={`${testId}-meal-select`} className="h-9 w-36 text-xs"><SelectValue /></SelectTrigger>
        <SelectContent>{MEAL_TYPES.map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
      </Select>
      <Button data-testid={`${testId}-button`} size="sm" onClick={add} disabled={busy} className="h-9 rounded-full bg-emerald-700 hover:bg-emerald-800">
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}<span className="ml-1">Add to My Meal</span>
      </Button>
    </div>
  );
};
