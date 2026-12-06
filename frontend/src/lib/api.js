import axios from "axios";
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

export async function listOwn(table, { orderBy = "created_at", from, to, limit = 300, userId } = {}) {
  let q = supabase.from(table).select("*").order(orderBy, { ascending: false }).limit(limit);
  if (from) q = q.gte(orderBy, from);
  if (to) q = q.lt(orderBy, to);
  if (userId) q = q.eq("user_id", userId);
  return unwrap(await q);
}

export const insertRow = async (table, values) => unwrap(await supabase.from(table).insert(values).select().single());
export const updateRow = async (table, id, values) => unwrap(await supabase.from(table).update(values).eq("id", id).select().single());
export const deleteRow = async (table, id) => unwrap(await supabase.from(table).delete().eq("id", id));

export const listFoods = async () =>
  unwrap(await supabase.from("food_items").select("*").order("name"));

export async function getPreferences(userId) {
  const { data, error } = await supabase.from("user_preferences").select("*").eq("user_id", userId).maybeSingle();
  return error ? null : data;
}

export const savePreferences = async (userId, values) =>
  unwrap(await supabase.from("user_preferences").upsert({ user_id: userId, ...values }, { onConflict: "user_id" }).select().single());

const isoDay = (d) => {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
};

export async function getWater(userId, date) {
  const row = unwrap(await supabase.from("water_logs").select("glasses").eq("user_id", userId).eq("log_date", isoDay(date)).maybeSingle());
  return row?.glasses ?? 0;
}

export const setWater = async (userId, date, glasses) =>
  unwrap(await supabase.from("water_logs").upsert({ user_id: userId, log_date: isoDay(date), glasses }, { onConflict: "user_id,log_date" }).select().single());

export async function listMealsBetween(from, to) {
  return unwrap(await supabase.from("meals").select("*").gte("eaten_at", from).lt("eaten_at", to).order("eaten_at", { ascending: false }));
}

export async function apiPost(path, body) {
  const { data } = await supabase.auth.getSession();
  const res = await axios.post(`${process.env.REACT_APP_BACKEND_URL || ""}/api${path}`, body, {
    headers: { Authorization: `Bearer ${data.session?.access_token}` },
  });
  return res.data;
}

export async function uploadFoodImage(userId, file) {
  return uploadImage(userId, file);
}
