import { useState } from "react";
import { format } from "date-fns";
import { Trash2, UtensilsCrossed } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { DASH } from "@/constants/testIds";
import { mealLabel } from "@/lib/nutrition";

const r = (n) => Math.round(Number(n));

const MealCard = ({ meal, onDelete, i }) => (
  <div data-testid={DASH.mealCard(meal.id)} className="group flex gap-4 bg-white rounded-2xl border border-stone-200/80 p-3 shadow-sm hover:shadow-md transition-shadow nl-rise" style={{ animationDelay: `${i * 60}ms` }}>
    <div className="h-20 w-20 shrink-0 rounded-xl overflow-hidden bg-stone-100 grid place-items-center">
      {meal.image_url
        ? <img data-testid={DASH.mealImage(meal.id)} src={meal.image_url} alt={meal.name} className="h-full w-full object-cover" />
        : <UtensilsCrossed className="h-6 w-6 text-stone-400" />}
    </div>
    <div className="flex-1 min-w-0 py-1">
      <div className="flex items-center gap-2">
        <span className="text-[10px] font-semibold uppercase tracking-wider rounded-full bg-emerald-50 text-emerald-800 px-2 py-0.5">{mealLabel(meal.meal_type)}</span>
        {meal.entry_source && meal.entry_source !== "manual" && <span className="text-[10px] font-semibold uppercase tracking-wider rounded-full bg-orange-50 text-orange-700 px-2 py-0.5">{meal.entry_source.replace("_", " ")}</span>}
        <span className="text-xs text-stone-400">{format(new Date(meal.eaten_at), "h:mm a")}</span>
      </div>
      <p className="mt-1 font-semibold text-stone-900 truncate">{meal.name}</p>
      <p className="mt-0.5 font-mono text-xs text-stone-500">
        <b className="text-stone-900">{r(meal.calories)} kcal</b> · <span className="text-orange-600">{r(meal.protein)}g P</span> · <span className="text-cyan-700">{r(meal.carbs)}g C</span> · <span className="text-yellow-700">{r(meal.fat)}g F</span>
        {" "}· <span className="text-emerald-700">{r(meal.fibre ?? 0)}g fibre</span> · <span className="text-pink-600">{r(meal.sugar ?? 0)}g sugar</span> · <span className="text-indigo-600">{r(meal.sodium ?? 0)}mg Na</span>
      </p>
      {meal.items?.length > 0 && (
        <p className="mt-1 text-xs text-stone-500 truncate">
          {meal.items.map((i) => `${i.quantity} ${i.unit === "g" ? "g" : i.unit} ${i.name}`).join(" · ")}
        </p>
      )}
      {!meal.items?.length && meal.notes && <p className="mt-1 text-xs text-stone-500 truncate">{meal.notes}</p>}
    </div>
    <Button data-testid={DASH.deleteMeal(meal.id)} variant="ghost" size="icon" className="self-center text-stone-400 hover:text-red-600" onClick={() => onDelete(meal)} aria-label="Delete meal">
      <Trash2 className="h-4 w-4" />
    </Button>
  </div>
);

export const MealList = ({ meals, onDelete, onAdd }) => {
  const [target, setTarget] = useState(null);
  if (!meals.length) {
    return (
      <div data-testid={DASH.emptyState} className="rounded-2xl border border-dashed border-stone-300 bg-white/60 p-10 text-center">
        <UtensilsCrossed className="h-8 w-8 mx-auto text-stone-400" />
        <p className="mt-3 font-semibold text-stone-800">No meals logged for this day</p>
        <Button onClick={onAdd} variant="outline" className="mt-4 rounded-full">Log your first meal</Button>
      </div>
    );
  }
  return (
    <div data-testid={DASH.mealList} className="space-y-3">
      {meals.map((m, i) => <MealCard key={m.id} meal={m} i={i} onDelete={setTarget} />)}
      <AlertDialog open={!!target} onOpenChange={(o) => !o && setTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this meal?</AlertDialogTitle>
            <AlertDialogDescription>"{target?.name}" and its photo will be removed permanently.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction data-testid={DASH.confirmDelete} className="bg-red-600 hover:bg-red-700" onClick={() => { onDelete(target); setTarget(null); }}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
