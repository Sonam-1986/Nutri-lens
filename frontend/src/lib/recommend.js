import { foodToItem, itemNutrition } from "@/lib/nutrition";

const DIET_ALLOWED = {
  vegan: ["vegan"], vegetarian: ["vegan", "veg"], eggetarian: ["vegan", "veg", "egg"],
  pescatarian: ["vegan", "veg", "egg", "fish"], non_vegetarian: ["vegan", "veg", "egg", "fish", "meat"],
};
const RESTRICT = { lactose_intolerance: "lactose", gluten_intolerance: "gluten", peanut_allergy: "peanut", nut_allergy: "nut", soy_allergy: "soy" };
const SLOT_MEAL = { breakfast: "breakfast", snack: "evening_snack", lunch: "lunch", dinner: "dinner" };

export const allowedFoods = (foods, profile) => {
  const diets = DIET_ALLOWED[profile?.diet_type] || DIET_ALLOWED.non_vegetarian;
  const blocked = (profile?.restrictions || []).map((r) => RESTRICT[r]).filter(Boolean);
  return foods.filter((f) => f.is_active !== false && diets.includes(f.diet) && !f.allergens?.some((a) => blocked.includes(a)));
};

const rank = (foods, score, n = 3) =>
  foods.map((f) => ({ f, item: foodToItem(f) }))
    .map((x) => ({ ...x, n: itemNutrition(x.item) }))
    .sort((a, b) => score(b.n, b.f) - score(a.n, a.f)).slice(0, n);

// Rule-based suggestions from the user's real intake vs targets, using only foods allowed by their diet and restrictions
export function recommend(foods, profile, totals, targets) {
  const ok = allowedFoods(foods, profile);
  const groups = [];
  const used = new Set();
  const add = (gap, reason, list) => {
    const fresh = list.filter(({ f }) => !used.has(f.key));
    fresh.forEach(({ f }) => used.add(f.key));
    return fresh.length && groups.push({
      gap, reason,
      items: fresh.map(({ f, item, n }) => ({ food: f, item, nutrition: n, meal: SLOT_MEAL[f.meal_slots?.[0]] || "lunch" })),
    });
  };
  const pick = (list, score, n = 3) => rank(list.filter((f) => !used.has(f.key)), score, n);
  const pGap = targets.protein - totals.protein;
  if (pGap > 10) add("Protein", `About ${Math.round(pGap)} g below your protein target today.`, pick(ok, (n) => n.protein / Math.max(n.kcal, 1) * 100 + n.protein / 10));
  const fGap = targets.fibre - totals.fibre;
  if (fGap > 5) add("Fibre", `About ${Math.round(fGap)} g below your fibre target. Vegetables, fruits and legumes help.`, pick(ok, (n) => n.fibre * 10 - n.sugar));
  if (totals.fat < targets.fat * 0.6) add("Healthy fats", "Fat intake is low today. Small portions of healthy-fat foods can help.", pick(ok.filter((f) => f.highlights?.includes("healthy_fat")), (n) => n.fat));
  add("Calcium-rich options", "NutriLens doesn't measure calcium from your logs. These foods are naturally calcium-rich.", pick(ok.filter((f) => f.highlights?.includes("calcium")), (n) => n.protein));
  const kGap = targets.kcal - totals.kcal;
  if (!groups.length || (groups.length === 1 && kGap > 300)) add("Balanced energy", `${Math.max(0, Math.round(kGap))} kcal remaining. Balanced options for your next meal.`, pick(ok, (n) => n.protein + n.fibre * 2 - n.sugar - Math.abs(n.kcal - 250) / 25));
  return groups;
}
