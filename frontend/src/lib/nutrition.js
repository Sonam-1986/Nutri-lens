import { apiPost } from "@/lib/api";

export const NUTRIENTS = [
  { key: "kcal", label: "Energy", unit: "kcal", color: "text-stone-900" },
  { key: "protein", label: "Protein", unit: "g", color: "text-orange-600" },
  { key: "carbs", label: "Carbs", unit: "g", color: "text-cyan-700" },
  { key: "fat", label: "Fat", unit: "g", color: "text-yellow-600" },
  { key: "fibre", label: "Fibre", unit: "g", color: "text-emerald-700" },
  { key: "sugar", label: "Sugar", unit: "g", color: "text-pink-600" },
  { key: "sodium", label: "Sodium", unit: "mg", color: "text-indigo-600" },
];

const ZERO = Object.fromEntries(NUTRIENTS.map((n) => [n.key, 0]));
export const round1 = (n) => Math.round(n * 10) / 10;

export const itemGrams = (it) => (Number(it.quantity) || 0) * (it.units?.[it.unit] ?? 0);

export const itemNutrition = (it) => {
  if (!it.found || !it.per_100g) return null;
  const f = itemGrams(it) / 100;
  return Object.fromEntries(NUTRIENTS.map((n) => [n.key, round1((it.per_100g[n.key] || 0) * f)]));
};

export const sumItems = (items) =>
  items.reduce((t, it) => {
    const n = itemNutrition(it);
    if (!n) return t;
    return Object.fromEntries(NUTRIENTS.map(({ key }) => [key, round1(t[key] + n[key])]));
  }, { ...ZERO });

export async function analyzeMeal(text) {
  return (await apiPost("/nutrition/analyze", { text })).items;
}

export const foodToItem = (f, quantity = 1, unit) => ({
  id: crypto.randomUUID(), key: f.key, name: f.name, found: true, source: f.source,
  per_100g: Object.fromEntries(NUTRIENTS.map((n) => [n.key, Number(f[n.key]) || 0])),
  units: { ...(f.units || {}), g: 1 }, unit: unit || f.default_unit, quantity,
  portion_estimated: false, grams_estimated: false,
});

export const MEAL_TYPES = [
  ["breakfast", "Breakfast"], ["morning_snack", "Morning snack"], ["lunch", "Lunch"],
  ["evening_snack", "Evening snack"], ["dinner", "Dinner"],
];
export const mealLabel = (t) => Object.fromEntries([...MEAL_TYPES, ["snack", "Snack"]])[t] || t;

export const toMealRecord = (items) => {
  const found = items.filter((i) => i.found);
  const t = sumItems(found);
  return {
    name: found.map((i) => i.name).join(", ").slice(0, 200),
    calories: t.kcal, protein: t.protein, carbs: t.carbs, fat: t.fat,
    fibre: t.fibre, sugar: t.sugar, sodium: t.sodium,
    items: found.map((i) => ({
      name: i.name, quantity: Number(i.quantity), unit: i.unit, grams: round1(itemGrams(i)),
      source: i.source, estimated_portion: i.portion_estimated || i.grams_estimated, nutrition: itemNutrition(i),
    })),
  };
};
