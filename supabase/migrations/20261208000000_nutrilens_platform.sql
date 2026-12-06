-- NutriLens migration 003: full platform (profile details, food database, BMI, water, scans,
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
insert into public.food_items (key, name, aliases, kcal, protein, carbs, fat, fibre, sugar, sodium, units, default_unit, source, diet, allergens, highlights, meal_slots) values
  ('egg_boiled', 'Boiled egg', 'hard boiled egg, anda', 155, 12.6, 1.1, 10.6, 0, 1.1, 124, '{"egg": 50}'::jsonb, 'egg', 'USDA FoodData Central (SR Legacy)', 'egg', '{}'::text[], '{}'::text[], array['breakfast', 'snack']::text[]),
  ('egg_fried', 'Fried egg', 'egg fry, bull''s eye', 196, 13.6, 0.8, 14.8, 0, 0.4, 207, '{"egg": 46}'::jsonb, 'egg', 'USDA FoodData Central (SR Legacy)', 'egg', '{}'::text[], '{}'::text[], array['lunch', 'dinner']::text[]),
  ('egg_omelette', 'Omelette', 'omelet, masala omelette', 154, 10.6, 0.6, 11.7, 0, 0.3, 155, '{"2-egg omelette": 120}'::jsonb, '2-egg omelette', 'USDA FoodData Central (SR Legacy)', 'egg', '{}'::text[], '{}'::text[], array['breakfast']::text[]),
  ('egg_bhurji', 'Scrambled egg / egg bhurji', 'scrambled eggs', 149, 10.0, 1.6, 11.0, 0, 1.4, 145, '{"katori": 100}'::jsonb, 'katori', 'USDA FoodData Central (SR Legacy)', 'egg', '{}'::text[], '{}'::text[], array['breakfast']::text[]),
  ('egg_curry', 'Egg curry', 'anda curry', 140, 8.0, 5.0, 10.0, 1.0, 2.0, 350, '{"katori": 150}'::jsonb, 'katori', 'Standard Indian home recipe estimate (IFCT 2017 ingredient values)', 'egg', '{}'::text[], '{}'::text[], array['lunch', 'dinner']::text[]),
  ('bread_white', 'White bread', 'bread slice, sandwich bread', 266, 7.6, 49.4, 3.3, 2.7, 5.3, 491, '{"slice": 25}'::jsonb, 'slice', 'USDA FoodData Central (SR Legacy)', 'veg', array['gluten']::text[], '{}'::text[], array['lunch', 'dinner']::text[]),
  ('bread_brown', 'Brown / whole-wheat bread', 'brown bread, wheat bread, whole wheat bread', 247, 13.0, 41.3, 3.4, 6.8, 5.6, 450, '{"slice": 32}'::jsonb, 'slice', 'USDA FoodData Central (SR Legacy)', 'veg', array['gluten']::text[], '{}'::text[], array['breakfast']::text[]),
  ('roti', 'Roti / chapati (no ghee)', 'chapati, chapatti, phulka, fulka, wheat roti', 240, 8.0, 48.0, 1.1, 8.3, 0.4, 5, '{"roti": 40}'::jsonb, 'roti', 'Standard Indian home recipe estimate (IFCT 2017 ingredient values)', 'vegan', array['gluten']::text[], '{}'::text[], array['lunch', 'dinner']::text[]),
  ('roti_ghee', 'Roti with ghee', 'ghee roti, chapati with ghee', 290, 7.6, 45.6, 6.0, 7.9, 0.4, 5, '{"roti": 42}'::jsonb, 'roti', 'Standard Indian home recipe estimate (IFCT 2017 ingredient values)', 'veg', array['lactose', 'gluten']::text[], '{}'::text[], array['lunch', 'dinner']::text[]),
  ('paratha', 'Plain paratha', 'parantha, lachha paratha', 294, 6.5, 39.0, 12.0, 7.0, 0.5, 200, '{"paratha": 65}'::jsonb, 'paratha', 'Standard Indian home recipe estimate (IFCT 2017 ingredient values)', 'veg', array['gluten']::text[], '{}'::text[], array['breakfast']::text[]),
  ('aloo_paratha', 'Aloo paratha', 'potato paratha', 242, 5.5, 33.0, 10.0, 4.5, 1.0, 320, '{"paratha": 120}'::jsonb, 'paratha', 'Standard Indian home recipe estimate (IFCT 2017 ingredient values)', 'veg', array['gluten']::text[], '{}'::text[], array['breakfast']::text[]),
  ('puri', 'Puri', 'poori', 350, 6.5, 42.0, 17.0, 4.5, 0.5, 150, '{"puri": 25}'::jsonb, 'puri', 'Standard Indian home recipe estimate (IFCT 2017 ingredient values)', 'vegan', array['gluten']::text[], '{}'::text[], array['lunch', 'dinner']::text[]),
  ('rice_white', 'Cooked white rice', 'rice, plain rice, chawal, steamed rice, boiled rice', 130, 2.7, 28.2, 0.3, 0.4, 0.1, 1, '{"katori": 150, "cup": 158, "plate": 250}'::jsonb, 'katori', 'USDA FoodData Central (SR Legacy)', 'vegan', '{}'::text[], '{}'::text[], array['lunch', 'dinner']::text[]),
  ('rice_brown', 'Cooked brown rice', 'brown rice', 123, 2.7, 25.6, 1.0, 1.6, 0.2, 4, '{"katori": 150, "cup": 195}'::jsonb, 'katori', 'USDA FoodData Central (SR Legacy)', 'vegan', '{}'::text[], '{}'::text[], array['lunch', 'dinner']::text[]),
  ('jeera_rice', 'Jeera rice', 'cumin rice', 160, 2.8, 28.0, 4.0, 0.6, 0.1, 200, '{"katori": 150, "plate": 250}'::jsonb, 'katori', 'Standard Indian home recipe estimate (IFCT 2017 ingredient values)', 'veg', '{}'::text[], '{}'::text[], array['lunch', 'dinner']::text[]),
  ('veg_pulao', 'Veg pulao', 'pulav, vegetable pulao', 150, 3.0, 24.0, 4.6, 1.5, 1.0, 260, '{"katori": 150, "plate": 250}'::jsonb, 'plate', 'Standard Indian home recipe estimate (IFCT 2017 ingredient values)', 'vegan', '{}'::text[], '{}'::text[], array['lunch', 'dinner']::text[]),
  ('chicken_biryani', 'Chicken biryani', 'biryani', 170, 9.0, 21.0, 5.5, 0.8, 0.8, 380, '{"plate": 300, "katori": 150}'::jsonb, 'plate', 'Standard Indian home recipe estimate (IFCT 2017 ingredient values)', 'meat', '{}'::text[], '{}'::text[], array['lunch', 'dinner']::text[]),
  ('veg_biryani', 'Veg biryani', 'vegetable biryani', 155, 3.5, 24.0, 5.0, 1.8, 1.2, 330, '{"plate": 300, "katori": 150}'::jsonb, 'plate', 'Standard Indian home recipe estimate (IFCT 2017 ingredient values)', 'vegan', '{}'::text[], '{}'::text[], array['lunch', 'dinner']::text[]),
  ('curd_rice', 'Curd rice', 'dahi chawal, thayir sadam', 120, 3.0, 19.0, 3.4, 0.5, 2.0, 200, '{"katori": 200}'::jsonb, 'katori', 'Standard Indian home recipe estimate (IFCT 2017 ingredient values)', 'veg', array['lactose']::text[], '{}'::text[], array['lunch', 'dinner']::text[]),
  ('khichdi', 'Khichdi (rice + moong dal)', 'khichri, kichdi, dal khichdi', 120, 4.5, 20.0, 2.5, 2.3, 0.4, 230, '{"katori": 200, "plate": 300}'::jsonb, 'katori', 'Standard Indian home recipe estimate (IFCT 2017 ingredient values)', 'veg', '{}'::text[], '{}'::text[], array['lunch', 'dinner']::text[]),
  ('dal', 'Dal (toor/moong, with tadka)', 'daal, toor dal, arhar dal, moong dal, masoor dal, yellow dal, dal tadka, dal fry', 116, 6.8, 15.8, 3.0, 4.0, 0.8, 290, '{"katori": 150}'::jsonb, 'katori', 'Standard Indian home recipe estimate (IFCT 2017 ingredient values)', 'veg', '{}'::text[], array['iron']::text[], array['lunch', 'dinner']::text[]),
  ('dal_makhani', 'Dal makhani', 'maa ki dal, black dal', 140, 6.0, 13.0, 7.0, 4.0, 1.5, 320, '{"katori": 150}'::jsonb, 'katori', 'Standard Indian home recipe estimate (IFCT 2017 ingredient values)', 'veg', array['lactose']::text[], '{}'::text[], array['lunch', 'dinner']::text[]),
  ('rajma', 'Rajma curry', 'kidney bean curry, rajma masala', 115, 5.5, 15.0, 3.5, 5.0, 1.5, 300, '{"katori": 150}'::jsonb, 'katori', 'Standard Indian home recipe estimate (IFCT 2017 ingredient values)', 'vegan', '{}'::text[], array['iron']::text[], array['lunch', 'dinner']::text[]),
  ('chole', 'Chole / chana masala', 'chickpea curry, chana, chhole', 140, 6.5, 18.0, 5.0, 6.0, 2.5, 320, '{"katori": 150}'::jsonb, 'katori', 'Standard Indian home recipe estimate (IFCT 2017 ingredient values)', 'vegan', '{}'::text[], array['iron']::text[], array['lunch', 'dinner']::text[]),
  ('sambar', 'Sambar', 'sambhar', 65, 3.2, 8.5, 2.0, 2.4, 2.0, 300, '{"katori": 150}'::jsonb, 'katori', 'Standard Indian home recipe estimate (IFCT 2017 ingredient values)', 'vegan', '{}'::text[], '{}'::text[], array['lunch', 'dinner']::text[]),
  ('rasam', 'Rasam', 'saaru', 30, 1.0, 4.5, 1.0, 0.8, 1.5, 350, '{"katori": 150}'::jsonb, 'katori', 'Standard Indian home recipe estimate (IFCT 2017 ingredient values)', 'vegan', '{}'::text[], '{}'::text[], array['lunch', 'dinner']::text[]),
  ('poha', 'Poha', 'kanda poha, aval, beaten rice, flattened rice', 165, 3.2, 27.0, 5.0, 1.5, 1.8, 280, '{"plate": 150, "katori": 100}'::jsonb, 'plate', 'Standard Indian home recipe estimate (IFCT 2017 ingredient values)', 'vegan', array['peanut']::text[], '{}'::text[], array['breakfast']::text[]),
  ('upma', 'Upma', 'rava upma, sooji upma, uppittu', 150, 3.6, 22.0, 5.2, 1.8, 1.2, 300, '{"plate": 150, "katori": 100}'::jsonb, 'plate', 'Standard Indian home recipe estimate (IFCT 2017 ingredient values)', 'vegan', array['gluten']::text[], '{}'::text[], array['breakfast']::text[]),
  ('idli', 'Idli', 'idly, rice idli', 130, 4.0, 27.0, 0.4, 1.5, 0.3, 250, '{"idli": 40}'::jsonb, 'idli', 'Standard Indian home recipe estimate (IFCT 2017 ingredient values)', 'vegan', '{}'::text[], '{}'::text[], array['breakfast']::text[]),
  ('dosa', 'Plain dosa', 'dosai, sada dosa', 190, 4.2, 29.0, 6.2, 1.4, 0.4, 260, '{"dosa": 80}'::jsonb, 'dosa', 'Standard Indian home recipe estimate (IFCT 2017 ingredient values)', 'vegan', '{}'::text[], '{}'::text[], array['breakfast']::text[]),
  ('masala_dosa', 'Masala dosa', 'potato masala dosa', 195, 4.0, 28.0, 7.5, 2.2, 1.5, 300, '{"dosa": 180}'::jsonb, 'dosa', 'Standard Indian home recipe estimate (IFCT 2017 ingredient values)', 'vegan', '{}'::text[], '{}'::text[], array['breakfast']::text[]),
  ('medu_vada', 'Medu vada', 'vada, urad vada, vadai', 280, 8.0, 26.0, 16.0, 4.0, 0.8, 300, '{"vada": 50}'::jsonb, 'vada', 'Standard Indian home recipe estimate (IFCT 2017 ingredient values)', 'vegan', '{}'::text[], '{}'::text[], array['lunch', 'dinner']::text[]),
  ('uttapam', 'Uttapam', 'uthappam, onion uttapam', 170, 4.5, 26.0, 5.0, 2.0, 1.2, 280, '{"uttapam": 120}'::jsonb, 'uttapam', 'Standard Indian home recipe estimate (IFCT 2017 ingredient values)', 'vegan', '{}'::text[], '{}'::text[], array['breakfast']::text[]),
  ('coconut_chutney', 'Coconut chutney', 'nariyal chutney, chutney', 220, 2.5, 8.0, 20.0, 4.5, 3.0, 200, '{"tbsp": 15, "katori": 50}'::jsonb, 'tbsp', 'Standard Indian home recipe estimate (IFCT 2017 ingredient values)', 'vegan', '{}'::text[], '{}'::text[], array['lunch', 'dinner']::text[]),
  ('dhokla', 'Dhokla', 'khaman dhokla, khaman', 160, 6.5, 24.0, 4.5, 2.0, 3.5, 450, '{"piece": 30}'::jsonb, 'piece', 'Standard Indian home recipe estimate (IFCT 2017 ingredient values)', 'vegan', '{}'::text[], '{}'::text[], array['breakfast', 'snack']::text[]),
  ('besan_chilla', 'Besan chilla', 'chilla, gram flour pancake, cheela', 190, 8.5, 22.0, 7.5, 4.0, 2.0, 280, '{"chilla": 70}'::jsonb, 'chilla', 'Standard Indian home recipe estimate (IFCT 2017 ingredient values)', 'vegan', '{}'::text[], array['iron']::text[], array['breakfast']::text[]),
  ('paneer', 'Paneer', 'cottage cheese, raw paneer', 265, 18.3, 1.2, 20.8, 0, 1.2, 18, '{"cube": 20, "katori": 100}'::jsonb, 'katori', 'IFCT 2017, National Institute of Nutrition (India)', 'veg', array['lactose']::text[], array['calcium']::text[], array['lunch', 'dinner']::text[]),
  ('palak_paneer', 'Palak paneer', 'spinach paneer, saag paneer', 135, 6.8, 5.5, 9.8, 2.2, 1.5, 320, '{"katori": 150}'::jsonb, 'katori', 'Standard Indian home recipe estimate (IFCT 2017 ingredient values)', 'veg', array['lactose']::text[], array['calcium', 'iron']::text[], array['lunch', 'dinner']::text[]),
  ('paneer_butter_masala', 'Paneer butter masala', 'paneer makhani, shahi paneer, paneer curry', 210, 7.5, 8.0, 16.5, 1.2, 4.0, 380, '{"katori": 150}'::jsonb, 'katori', 'Standard Indian home recipe estimate (IFCT 2017 ingredient values)', 'veg', array['lactose']::text[], '{}'::text[], array['lunch', 'dinner']::text[]),
  ('mixed_veg_sabzi', 'Mixed vegetable sabzi', 'sabzi, sabji, subzi, veg curry, vegetable curry, mix veg', 85, 2.2, 9.0, 4.6, 3.0, 3.0, 250, '{"katori": 150}'::jsonb, 'katori', 'Standard Indian home recipe estimate (IFCT 2017 ingredient values)', 'vegan', '{}'::text[], '{}'::text[], array['lunch', 'dinner']::text[]),
  ('aloo_sabzi', 'Aloo sabzi', 'potato sabzi, aloo curry, aloo bhaji, jeera aloo', 110, 1.9, 14.0, 5.2, 1.8, 1.0, 260, '{"katori": 150}'::jsonb, 'katori', 'Standard Indian home recipe estimate (IFCT 2017 ingredient values)', 'vegan', '{}'::text[], '{}'::text[], array['lunch', 'dinner']::text[]),
  ('bhindi_sabzi', 'Bhindi sabzi', 'okra, bhindi fry, bhindi masala', 90, 2.0, 8.0, 5.5, 3.2, 1.5, 230, '{"katori": 150}'::jsonb, 'katori', 'Standard Indian home recipe estimate (IFCT 2017 ingredient values)', 'vegan', '{}'::text[], '{}'::text[], array['lunch', 'dinner']::text[]),
  ('aloo_gobi', 'Aloo gobi', 'cauliflower potato sabzi, gobi sabzi', 95, 2.3, 10.5, 5.0, 2.8, 2.2, 250, '{"katori": 150}'::jsonb, 'katori', 'Standard Indian home recipe estimate (IFCT 2017 ingredient values)', 'vegan', '{}'::text[], '{}'::text[], array['lunch', 'dinner']::text[]),
  ('chicken_curry', 'Chicken curry', 'chicken masala, chicken gravy', 150, 13.0, 5.0, 9.0, 1.0, 2.0, 400, '{"katori": 150}'::jsonb, 'katori', 'Standard Indian home recipe estimate (IFCT 2017 ingredient values)', 'meat', '{}'::text[], '{}'::text[], array['lunch', 'dinner']::text[]),
  ('fish_curry', 'Fish curry', 'machli curry, meen curry', 120, 13.0, 4.0, 6.0, 0.8, 1.5, 380, '{"katori": 150}'::jsonb, 'katori', 'Standard Indian home recipe estimate (IFCT 2017 ingredient values)', 'fish', '{}'::text[], '{}'::text[], array['lunch', 'dinner']::text[]),
  ('chicken_breast', 'Grilled chicken breast', 'chicken breast, boiled chicken', 165, 31.0, 0, 3.6, 0, 0, 74, '{"piece": 120}'::jsonb, 'piece', 'USDA FoodData Central (SR Legacy)', 'meat', '{}'::text[], '{}'::text[], array['lunch', 'dinner']::text[]),
  ('samosa', 'Samosa', 'aloo samosa', 310, 5.0, 32.0, 18.0, 3.0, 2.0, 420, '{"samosa": 60}'::jsonb, 'samosa', 'Standard Indian home recipe estimate (IFCT 2017 ingredient values)', 'vegan', array['gluten']::text[], '{}'::text[], array['snack']::text[]),
  ('pakora', 'Pakora', 'pakoda, bhajji, bhaji', 300, 7.0, 28.0, 18.0, 4.0, 2.0, 400, '{"piece": 20}'::jsonb, 'piece', 'Standard Indian home recipe estimate (IFCT 2017 ingredient values)', 'vegan', '{}'::text[], '{}'::text[], array['snack']::text[]),
  ('raita', 'Raita', 'boondi raita, cucumber raita', 60, 2.8, 5.0, 3.0, 0.4, 4.0, 150, '{"katori": 100}'::jsonb, 'katori', 'Standard Indian home recipe estimate (IFCT 2017 ingredient values)', 'veg', array['lactose']::text[], array['calcium']::text[], array['lunch', 'dinner']::text[]),
  ('kheer', 'Kheer', 'rice kheer, payasam', 130, 3.8, 18.0, 4.5, 0.2, 13.0, 50, '{"katori": 100}'::jsonb, 'katori', 'Standard Indian home recipe estimate (IFCT 2017 ingredient values)', 'veg', array['lactose']::text[], '{}'::text[], array['lunch', 'dinner']::text[]),
  ('gulab_jamun', 'Gulab jamun', 'gulabjamun', 375, 4.0, 55.0, 15.0, 0.3, 45.0, 30, '{"piece": 40}'::jsonb, 'piece', 'Standard Indian home recipe estimate (IFCT 2017 ingredient values)', 'veg', array['lactose']::text[], '{}'::text[], array['lunch', 'dinner']::text[]),
  ('chai', 'Masala chai (milk + sugar)', 'tea, chai, milk tea', 37, 1.1, 5.5, 1.1, 0, 5.4, 15, '{"cup": 150}'::jsonb, 'cup', 'Standard Indian home recipe estimate (IFCT 2017 ingredient values)', 'veg', array['lactose']::text[], '{}'::text[], array['breakfast', 'snack']::text[]),
  ('coffee_milk', 'Coffee with milk + sugar', 'filter coffee, coffee', 40, 1.3, 5.8, 1.3, 0, 5.6, 18, '{"cup": 150}'::jsonb, 'cup', 'Standard Indian home recipe estimate (IFCT 2017 ingredient values)', 'veg', array['lactose']::text[], '{}'::text[], array['breakfast']::text[]),
  ('lassi_sweet', 'Sweet lassi', 'lassi', 90, 3.0, 13.0, 3.0, 0, 12.5, 45, '{"glass": 250}'::jsonb, 'glass', 'Standard Indian home recipe estimate (IFCT 2017 ingredient values)', 'veg', array['lactose']::text[], '{}'::text[], array['snack']::text[]),
  ('buttermilk', 'Buttermilk / chaas', 'chaas, chhaas, mattha, majjige', 25, 1.5, 2.2, 1.0, 0, 2.0, 180, '{"glass": 250}'::jsonb, 'glass', 'Standard Indian home recipe estimate (IFCT 2017 ingredient values)', 'veg', array['lactose']::text[], array['calcium']::text[], array['snack']::text[]),
  ('milk_whole', 'Whole milk', 'milk, full cream milk, doodh', 61, 3.2, 4.8, 3.3, 0, 5.1, 43, '{"glass": 250, "cup": 240}'::jsonb, 'glass', 'USDA FoodData Central (SR Legacy)', 'veg', array['lactose']::text[], array['calcium']::text[], array['breakfast']::text[]),
  ('milk_toned', 'Toned milk', 'toned milk, low fat milk', 58, 3.1, 4.7, 3.0, 0, 4.7, 45, '{"glass": 250, "cup": 240}'::jsonb, 'glass', 'Typical Indian dairy label values', 'veg', array['lactose']::text[], array['calcium']::text[], array['breakfast']::text[]),
  ('curd', 'Curd / dahi (plain)', 'dahi, yogurt, yoghurt, plain curd', 61, 3.5, 4.7, 3.3, 0, 4.7, 46, '{"katori": 150, "tbsp": 15}'::jsonb, 'katori', 'USDA FoodData Central (SR Legacy)', 'veg', array['lactose']::text[], array['calcium']::text[], array['snack']::text[]),
  ('oats_cooked', 'Oats porridge (with water)', 'oatmeal, oats', 71, 2.5, 12.0, 1.5, 1.7, 0.3, 4, '{"katori": 150, "cup": 234}'::jsonb, 'katori', 'USDA FoodData Central (SR Legacy)', 'vegan', array['gluten']::text[], '{}'::text[], array['breakfast']::text[]),
  ('banana', 'Banana', 'kela', 89, 1.1, 22.8, 0.3, 2.6, 12.2, 1, '{"banana": 118}'::jsonb, 'banana', 'USDA FoodData Central (SR Legacy)', 'vegan', '{}'::text[], '{}'::text[], array['snack']::text[]),
  ('apple', 'Apple', 'seb', 52, 0.3, 13.8, 0.2, 2.4, 10.4, 1, '{"apple": 182}'::jsonb, 'apple', 'USDA FoodData Central (SR Legacy)', 'vegan', '{}'::text[], '{}'::text[], array['snack']::text[]),
  ('orange', 'Orange', 'santra, narangi', 47, 0.9, 11.8, 0.1, 2.4, 9.4, 0, '{"orange": 131}'::jsonb, 'orange', 'USDA FoodData Central (SR Legacy)', 'vegan', '{}'::text[], '{}'::text[], array['snack']::text[]),
  ('mango', 'Mango', 'aam', 60, 0.8, 15.0, 0.4, 1.6, 13.7, 1, '{"mango": 200, "cup": 165}'::jsonb, 'mango', 'USDA FoodData Central (SR Legacy)', 'vegan', '{}'::text[], '{}'::text[], array['snack']::text[]),
  ('papaya', 'Papaya', 'papita', 43, 0.5, 10.8, 0.3, 1.7, 7.8, 8, '{"cup": 145}'::jsonb, 'cup', 'USDA FoodData Central (SR Legacy)', 'vegan', '{}'::text[], '{}'::text[], array['snack']::text[]),
  ('potato_boiled', 'Boiled potato', 'aloo, potato', 87, 1.9, 20.1, 0.1, 1.8, 0.9, 4, '{"potato": 150}'::jsonb, 'potato', 'USDA FoodData Central (SR Legacy)', 'vegan', '{}'::text[], '{}'::text[], array['lunch', 'dinner']::text[]),
  ('cucumber', 'Cucumber', 'kheera, salad', 15, 0.7, 3.6, 0.1, 0.5, 1.7, 2, '{"cup": 104}'::jsonb, 'cup', 'USDA FoodData Central (SR Legacy)', 'vegan', '{}'::text[], '{}'::text[], array['snack']::text[]),
  ('peanuts', 'Peanuts (roasted)', 'moongphali, groundnuts', 585, 23.7, 21.5, 49.7, 8.0, 4.2, 6, '{"handful": 28, "tbsp": 9}'::jsonb, 'handful', 'USDA FoodData Central (SR Legacy)', 'vegan', array['peanut']::text[], array['healthy_fat']::text[], array['snack']::text[]),
  ('almonds', 'Almonds', 'badam', 579, 21.2, 21.6, 49.9, 12.5, 4.4, 1, '{"almond": 1.2, "handful": 28}'::jsonb, 'handful', 'USDA FoodData Central (SR Legacy)', 'vegan', array['nut']::text[], array['calcium', 'healthy_fat']::text[], array['snack']::text[]),
  ('ghee', 'Ghee', 'clarified butter', 900, 0, 0, 99.5, 0, 0, 2, '{"tsp": 5, "tbsp": 13}'::jsonb, 'tsp', 'USDA FoodData Central (SR Legacy)', 'veg', array['lactose']::text[], '{}'::text[], array['lunch', 'dinner']::text[]),
  ('butter', 'Butter (salted)', 'makhan', 717, 0.9, 0.1, 81.1, 0, 0.1, 643, '{"tsp": 5, "tbsp": 14}'::jsonb, 'tsp', 'USDA FoodData Central (SR Legacy)', 'veg', array['lactose']::text[], '{}'::text[], array['lunch', 'dinner']::text[]),
  ('sugar', 'Sugar', 'cheeni, shakkar', 387, 0, 100, 0, 0, 100, 1, '{"tsp": 4}'::jsonb, 'tsp', 'USDA FoodData Central (SR Legacy)', 'vegan', '{}'::text[], '{}'::text[], array['lunch', 'dinner']::text[])
on conflict (key) do nothing;

notify pgrst, 'reload schema';
