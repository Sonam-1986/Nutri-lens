export const ACTIVITY = [
  ["sedentary", "Sedentary (little exercise)", 1.2], ["light", "Light (1-3 days/week)", 1.375],
  ["moderate", "Moderate (3-5 days/week)", 1.55], ["active", "Active (6-7 days/week)", 1.725],
  ["very_active", "Very active (physical job)", 1.9],
];
export const GOALS = [
  ["weight_loss", "Weight Loss"], ["weight_gain", "Weight Gain"], ["weight_maintenance", "Weight Maintenance"],
  ["muscle_building", "Muscle Building"], ["general_fitness", "General Fitness"],
];
export const DIETS = [
  ["vegetarian", "Vegetarian"], ["non_vegetarian", "Non-Vegetarian"], ["vegan", "Vegan"],
  ["eggetarian", "Eggetarian"], ["pescatarian", "Pescatarian"],
];
export const RESTRICTIONS = [
  ["lactose_intolerance", "Lactose Intolerance"], ["gluten_intolerance", "Gluten Intolerance"],
  ["peanut_allergy", "Peanut Allergy"], ["nut_allergy", "Nut Allergy"], ["soy_allergy", "Soy Allergy"],
  ["other", "Other Allergies"],
];
export const label = (list, v) => list.find((x) => x[0] === v)?.[1] || v || "Not set";

export const ageFrom = (dob) => {
  if (!dob) return null;
  const d = new Date(dob), n = new Date();
  return n.getFullYear() - d.getFullYear() - (n < new Date(n.getFullYear(), d.getMonth(), d.getDate()) ? 1 : 0);
};

export const calcBmi = (h, w) => (h > 0 && w > 0 ? Math.round((w / (h / 100) ** 2) * 10) / 10 : null);

export const bmiCategory = (b) =>
  b == null ? null : b < 18.5 ? "Underweight" : b < 25 ? "Normal Weight" : b < 30 ? "Overweight" : "Obesity";

export const healthyRange = (h) => (h > 0 ? [18.5, 24.9].map((b) => Math.round(b * (h / 100) ** 2 * 10) / 10) : null);

// Mifflin-St Jeor BMR x activity, adjusted for goal; macros from common sports-nutrition ranges
export function computeTargets(p) {
  const age = ageFrom(p.date_of_birth);
  const w = Number(p.weight_kg), h = Number(p.height_cm);
  if (!age || !w || !h || !p.gender) return null;
  const bmr = 10 * w + 6.25 * h - 5 * age + (p.gender === "male" ? 5 : p.gender === "female" ? -161 : -78);
  const factor = ACTIVITY.find((a) => a[0] === p.activity_level)?.[2] || 1.375;
  const adj = { weight_loss: -500, weight_gain: 300, muscle_building: 250 }[p.fitness_goal] || 0;
  const kcal = Math.max(1200, Math.round(bmr * factor + adj));
  const perKg = { weight_loss: 1.6, muscle_building: 1.8, weight_gain: 1.5 }[p.fitness_goal] || 1.2;
  const protein = Math.round(w * perKg);
  const fat = Math.round((kcal * 0.27) / 9);
  return {
    daily_calorie_goal: kcal, protein_goal: protein, fat_goal: fat,
    carbs_goal: Math.max(50, Math.round((kcal - protein * 4 - fat * 9) / 4)),
    fibre_goal: Math.max(25, Math.round((kcal / 1000) * 14)),
    sugar_limit: Math.round((kcal * 0.1) / 4), sodium_limit: 2000,
  };
}

export const targetsOf = (p) => ({
  kcal: p?.daily_calorie_goal ?? 2000, protein: p?.protein_goal ?? 120, carbs: p?.carbs_goal ?? 250,
  fat: p?.fat_goal ?? 70, fibre: p?.fibre_goal ?? 30, sugar: p?.sugar_limit ?? 50, sodium: p?.sodium_limit ?? 2000,
});

export const mealTotals = (meals) =>
  meals.reduce((t, m) => ({
    kcal: t.kcal + Number(m.calories || 0), protein: t.protein + Number(m.protein || 0), carbs: t.carbs + Number(m.carbs || 0),
    fat: t.fat + Number(m.fat || 0), fibre: t.fibre + Number(m.fibre || 0), sugar: t.sugar + Number(m.sugar || 0),
    sodium: t.sodium + Number(m.sodium || 0),
  }), { kcal: 0, protein: 0, carbs: 0, fat: 0, fibre: 0, sugar: 0, sodium: 0 });
