"""Generates supabase/migrations/20261208000000_nutrilens_platform.sql (schema + food_items seed)."""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))
from nutrition_data import FOODS, food_entry  # noqa: E402

SCHEMA = r"""-- NutriLens migration 003: full platform (profile details, food database, BMI, water, scans,
-- diet plans, recommendations, wellness reports, activities, consultations, notifications, admin role).
-- Run AFTER migrations 001 and 002. Safe to re-run. Existing data is kept.

-- PROFILE DETAILS + PREFERENCES -------------------------------------------
alter table public.profiles
  add column if not exists date_of_birth date,
  add column if not exists gender text check (gender in ('male', 'female', 'other')),
  add column if not exists height_cm numeric(5,1) check (height_cm between 50 and 260),
  add column if not exists weight_kg numeric(5,1) check (weight_kg between 20 and 400),
  add column if not exists target_weight_kg numeric(5,1) check (target_weight_kg between 20 and 400),
  add column if not exists activity_level text check (activity_level in ('sedentary', 'light', 'moderate', 'active', 'very_active')),
  add column if not exists fitness_goal text check (fitness_goal in ('weight_loss', 'weight_gain', 'weight_maintenance', 'muscle_building', 'general_fitness')),
  add column if not exists fibre_goal integer not null default 30 check (fibre_goal between 0 and 200),
  add column if not exists sugar_limit integer not null default 50 check (sugar_limit between 0 and 500),
  add column if not exists sodium_limit integer not null default 2000 check (sodium_limit between 0 and 10000),
  add column if not exists water_goal_glasses integer not null default 8 check (water_goal_glasses between 1 and 30),
  add column if not exists is_admin boolean not null default false;

create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users (id) on delete cascade,
  diet_type text check (diet_type in ('vegetarian', 'non_vegetarian', 'vegan', 'eggetarian', 'pescatarian')),
  restrictions text[] not null default '{}',
  other_allergies text check (char_length(other_allergies) <= 300),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Admin helper (security definer avoids RLS recursion)
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select p.is_admin from public.profiles p where p.id = auth.uid()), false);
$$;

-- Users can never grant themselves admin; set it in the SQL editor instead
create or replace function public.protect_admin_flag()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if tg_op = 'INSERT' then new.is_admin := false;
    elsif new.is_admin is distinct from old.is_admin then new.is_admin := old.is_admin;
    end if;
  end if;
  return new;
end;
$$;
drop trigger if exists profiles_protect_admin on public.profiles;
create trigger profiles_protect_admin before insert or update on public.profiles
  for each row execute function public.protect_admin_flag();

-- MEALS (= meal entries): more categories + entry source ------------------
alter table public.meals drop constraint if exists meals_meal_type_check;
alter table public.meals add constraint meals_meal_type_check
  check (meal_type in ('breakfast', 'morning_snack', 'lunch', 'evening_snack', 'dinner', 'snack'));
alter table public.meals add column if not exists entry_source text not null default 'manual'
  check (entry_source in ('manual', 'scan', 'recommendation', 'diet_plan'));

-- FOOD DATABASE (food_items + per-100 g nutrition facts) ------------------
create table if not exists public.food_items (
  id uuid primary key default gen_random_uuid(),
  key text not null unique check (key ~ '^[a-z0-9_]{2,60}$'),
  name text not null check (char_length(name) between 1 and 120),
  aliases text not null default '',
  kcal numeric(6,1) not null check (kcal >= 0),
  protein numeric(5,1) not null default 0 check (protein >= 0),
  carbs numeric(5,1) not null default 0 check (carbs >= 0),
  fat numeric(5,1) not null default 0 check (fat >= 0),
  fibre numeric(5,1) not null default 0 check (fibre >= 0),
  sugar numeric(5,1) not null default 0 check (sugar >= 0),
  sodium numeric(7,1) not null default 0 check (sodium >= 0),
  units jsonb not null default '{}'::jsonb,
  default_unit text not null,
  source text not null,
  diet text not null default 'veg' check (diet in ('vegan', 'veg', 'egg', 'fish', 'meat')),
  allergens text[] not null default '{}',
  highlights text[] not null default '{}',
  meal_slots text[] not null default '{}',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists food_items_name_idx on public.food_items (lower(name));

-- PERSONAL TABLES ----------------------------------------------------------
create table if not exists public.bmi_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  height_cm numeric(5,1) not null check (height_cm between 50 and 260),
  weight_kg numeric(5,1) not null check (weight_kg between 20 and 400),
  age integer check (age between 2 and 120),
  gender text check (gender in ('male', 'female', 'other')),
  bmi numeric(4,1) not null,
  category text not null,
  recorded_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists bmi_records_user_idx on public.bmi_records (user_id, recorded_at desc);

create table if not exists public.water_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  log_date date not null,
  glasses integer not null default 0 check (glasses between 0 and 40),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, log_date)
);

create table if not exists public.food_image_analyses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  meal_id uuid references public.meals (id) on delete set null,
  image_path text,
  items jsonb not null default '[]'::jsonb,
  totals jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists food_image_analyses_user_idx on public.food_image_analyses (user_id, created_at desc);

create table if not exists public.diet_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  plan jsonb not null,
  targets jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists diet_plans_user_idx on public.diet_plans (user_id, created_at desc);

create table if not exists public.diet_recommendations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  food_item_key text not null,
  reason text,
  meal_id uuid references public.meals (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists diet_recommendations_user_idx on public.diet_recommendations (user_id, created_at desc);

create table if not exists public.health_concerns (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  concerns text[] not null check (cardinality(concerns) between 1 and 15),
  description text check (char_length(description) <= 1500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists health_concerns_user_idx on public.health_concerns (user_id, created_at desc);

create table if not exists public.wellness_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  health_concern_id uuid references public.health_concerns (id) on delete cascade,
  report jsonb not null,
  intake jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists wellness_reports_user_idx on public.wellness_reports (user_id, created_at desc);

create table if not exists public.wellness_activities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  activity_key text not null,
  title text not null,
  category text not null,
  duration_min integer not null check (duration_min between 1 and 300),
  completed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists wellness_activities_user_idx on public.wellness_activities (user_id, completed_at desc);

create table if not exists public.consultation_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  email text not null check (char_length(email) <= 200),
  concern text not null check (char_length(concern) between 1 and 200),
  category text not null,
  preferred_date date,
  description text check (char_length(description) <= 2000),
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'completed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists consultation_requests_user_idx on public.consultation_requests (user_id, created_at desc);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  body text,
  read boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists notifications_user_idx on public.notifications (user_id, created_at desc);

-- Daily totals per user (UTC days), respects RLS of meals
create or replace view public.daily_nutrition_summaries with (security_invoker = true) as
  select user_id, (eaten_at at time zone 'utc')::date as day,
         sum(calories) as calories, sum(protein) as protein, sum(carbs) as carbs, sum(fat) as fat,
         sum(fibre) as fibre, sum(sugar) as sugar, sum(sodium) as sodium, count(*) as meals
  from public.meals group by user_id, (eaten_at at time zone 'utc')::date;

-- updated_at triggers
do $$
declare t text;
begin
  foreach t in array array['user_preferences', 'food_items', 'bmi_records', 'water_logs', 'food_image_analyses', 'diet_plans',
    'diet_recommendations', 'health_concerns', 'wellness_reports', 'wellness_activities', 'consultation_requests', 'notifications']
  loop
    execute format('drop trigger if exists %I_set_updated_at on public.%I', t, t);
    execute format('create trigger %I_set_updated_at before update on public.%I for each row execute function public.set_updated_at()', t, t);
  end loop;
end $$;

-- ROW LEVEL SECURITY -------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['user_preferences', 'bmi_records', 'water_logs', 'food_image_analyses', 'diet_plans',
    'diet_recommendations', 'health_concerns', 'wellness_reports', 'wellness_activities']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('drop policy if exists %I on public.%I', t || '_select_own', t);
    execute format('create policy %I on public.%I for select to authenticated using ((select auth.uid()) = user_id)', t || '_select_own', t);
    execute format('drop policy if exists %I on public.%I', t || '_insert_own', t);
    execute format('create policy %I on public.%I for insert to authenticated with check ((select auth.uid()) = user_id)', t || '_insert_own', t);
    execute format('drop policy if exists %I on public.%I', t || '_update_own', t);
    execute format('create policy %I on public.%I for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t || '_update_own', t);
    execute format('drop policy if exists %I on public.%I', t || '_delete_own', t);
    execute format('create policy %I on public.%I for delete to authenticated using ((select auth.uid()) = user_id)', t || '_delete_own', t);
  end loop;
end $$;

alter table public.user_preferences alter column user_id set default auth.uid();

-- Food database: everyone signed in can read, only admins can change
alter table public.food_items enable row level security;
revoke all on public.food_items from anon;
grant select, insert, update, delete on public.food_items to authenticated;
drop policy if exists "food_items_read" on public.food_items;
create policy "food_items_read" on public.food_items for select to authenticated using (true);
drop policy if exists "food_items_admin_write" on public.food_items;
create policy "food_items_admin_write" on public.food_items for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Consultations: users create + read their own (cannot change status); admins read + update all
alter table public.consultation_requests enable row level security;
revoke all on public.consultation_requests from anon;
grant select, insert, update on public.consultation_requests to authenticated;
drop policy if exists "consult_select" on public.consultation_requests;
create policy "consult_select" on public.consultation_requests for select to authenticated
  using ((select auth.uid()) = user_id or public.is_admin());
drop policy if exists "consult_insert_own" on public.consultation_requests;
create policy "consult_insert_own" on public.consultation_requests for insert to authenticated
  with check ((select auth.uid()) = user_id and status = 'pending');
drop policy if exists "consult_admin_update" on public.consultation_requests;
create policy "consult_admin_update" on public.consultation_requests for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Notifications: users read + mark their own as read
alter table public.notifications enable row level security;
revoke all on public.notifications from anon;
grant select, update on public.notifications to authenticated;
drop policy if exists "notifications_select_own" on public.notifications;
create policy "notifications_select_own" on public.notifications for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "notifications_update_own" on public.notifications;
create policy "notifications_update_own" on public.notifications for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Admins can view all profiles (for the user list)
drop policy if exists "profiles_admin_select" on public.profiles;
create policy "profiles_admin_select" on public.profiles for select to authenticated using (public.is_admin());

grant select on public.daily_nutrition_summaries to authenticated;

-- SEED: NutriLens reference food database (per 100 g) ---------------------
"""


def q(s: str) -> str:
    return "'" + str(s).replace("'", "''") + "'"


def arr(xs) -> str:
    return "array[" + ", ".join(q(x) for x in xs) + "]::text[]" if xs else "'{}'::text[]"


rows = []
for key in FOODS:
    e = food_entry(key)
    units = {k: v for k, v in e["units"].items() if k != "g"}
    p = e["per_100g"]
    rows.append(f"({q(key)}, {q(e['name'])}, {q(e['aliases'])}, {p['kcal']}, {p['protein']}, {p['carbs']}, {p['fat']}, "
                f"{p['fibre']}, {p['sugar']}, {p['sodium']}, {q(json.dumps(units))}::jsonb, {q(e['default_unit'])}, "
                f"{q(e['source'])}, {q(e['diet'])}, {arr(e['allergens'])}, {arr(e['highlights'])}, {arr(e['meal_slots'])})")

seed = ("insert into public.food_items (key, name, aliases, kcal, protein, carbs, fat, fibre, sugar, sodium, units, "
        "default_unit, source, diet, allergens, highlights, meal_slots) values\n  " + ",\n  ".join(rows) +
        "\non conflict (key) do nothing;\n\nnotify pgrst, 'reload schema';\n")

out = ROOT / "supabase" / "migrations" / "20261208000000_nutrilens_platform.sql"
out.write_text(SCHEMA + seed)
print(out, len(rows), "foods")
