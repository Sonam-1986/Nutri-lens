import { supabase, FOOD_BUCKET } from "@/lib/supabase";

const unwrap = ({ data, error }) => {
  if (error) throw error;
  return data;
};

export const dayRange = (date) => {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return [start.toISOString(), end.toISOString()];
};

export async function getProfile(userId) {
  const existing = unwrap(await supabase.from("profiles").select("*").eq("id", userId).maybeSingle());
  if (existing) return existing;
  return unwrap(await supabase.from("profiles").insert({ id: userId }).select().single());
}

export async function updateProfile(userId, values) {
  return unwrap(await supabase.from("profiles").update(values).eq("id", userId).select().single());
}

export async function listMeals(date) {
  const [from, to] = dayRange(date);
  const meals = unwrap(
    await supabase.from("meals").select("*").gte("eaten_at", from).lt("eaten_at", to).order("eaten_at")
  );
  const paths = meals.filter((m) => m.image_path).map((m) => m.image_path);
  if (!paths.length) return meals;
  const signed = unwrap(await supabase.storage.from(FOOD_BUCKET).createSignedUrls(paths, 3600));
  const byPath = Object.fromEntries(signed.map((s) => [s.path, s.signedUrl]));
  return meals.map((m) => ({ ...m, image_url: byPath[m.image_path] || null }));
}

export async function listMealsRange(from, to) {
  return unwrap(
    await supabase.from("meals").select("eaten_at, calories").gte("eaten_at", from).lt("eaten_at", to)
  );
}

async function uploadImage(userId, file) {
  const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
  const path = `${userId}/${crypto.randomUUID()}.${ext}`;
  unwrap(await supabase.storage.from(FOOD_BUCKET).upload(path, file, { contentType: file.type, upsert: false }));
  return path;
}

export async function createMeal(userId, values, file) {
  const image_path = file ? await uploadImage(userId, file) : null;
  try {
    return unwrap(await supabase.from("meals").insert({ ...values, user_id: userId, image_path }).select().single());
  } catch (e) {
    if (image_path) await supabase.storage.from(FOOD_BUCKET).remove([image_path]);
    throw e;
  }
}

export async function deleteMeal(meal) {
  unwrap(await supabase.from("meals").delete().eq("id", meal.id));
  if (meal.image_path) await supabase.storage.from(FOOD_BUCKET).remove([meal.image_path]);
}
