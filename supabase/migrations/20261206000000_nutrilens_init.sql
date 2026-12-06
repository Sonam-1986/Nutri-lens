-- NutriLens initial schema: profiles, meals, RLS and private food image storage.
-- Safe to re-run.

create extension if not exists pgcrypto;

-- PROFILES ---------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text check (char_length(full_name) <= 120),
  dietary_preference text check (char_length(dietary_preference) <= 120),
  daily_calorie_goal integer not null default 2000 check (daily_calorie_goal between 500 and 10000),
  protein_goal integer not null default 120 check (protein_goal between 0 and 1000),
  carbs_goal integer not null default 250 check (carbs_goal between 0 and 2000),
  fat_goal integer not null default 70 check (fat_goal between 0 and 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- MEALS ------------------------------------------------------------------
create table if not exists public.meals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 200),
  meal_type text not null check (meal_type in ('breakfast', 'lunch', 'dinner', 'snack')),
  calories numeric(7,1) not null default 0 check (calories >= 0),
  protein numeric(6,1) not null default 0 check (protein >= 0),
  carbs numeric(6,1) not null default 0 check (carbs >= 0),
  fat numeric(6,1) not null default 0 check (fat >= 0),
  notes text check (char_length(notes) <= 2000),
  image_path text,
  eaten_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists meals_user_eaten_idx on public.meals (user_id, eaten_at desc);

-- updated_at trigger -----------------------------------------------------
create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- Auto-create a profile for each new auth user ---------------------------
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, left(new.raw_user_meta_data ->> 'full_name', 120))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill profiles for users that signed up before this migration
insert into public.profiles (id, full_name)
select id, left(raw_user_meta_data ->> 'full_name', 120) from auth.users
on conflict (id) do nothing;

-- ROW LEVEL SECURITY -----------------------------------------------------
alter table public.profiles enable row level security;
alter table public.meals enable row level security;

revoke all on public.profiles, public.meals from anon;
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.meals to authenticated;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert to authenticated with check ((select auth.uid()) = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

drop policy if exists "meals_select_own" on public.meals;
create policy "meals_select_own" on public.meals
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "meals_insert_own" on public.meals;
create policy "meals_insert_own" on public.meals
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "meals_update_own" on public.meals;
create policy "meals_update_own" on public.meals
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "meals_delete_own" on public.meals;
create policy "meals_delete_own" on public.meals
  for delete to authenticated using ((select auth.uid()) = user_id);

-- STORAGE: private bucket, files stored under <user_id>/<file> -----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('food-images', 'food-images', false, 5242880,
        array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "food_images_select_own" on storage.objects;
create policy "food_images_select_own" on storage.objects
  for select to authenticated
  using (bucket_id = 'food-images' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "food_images_insert_own" on storage.objects;
create policy "food_images_insert_own" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'food-images' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "food_images_update_own" on storage.objects;
create policy "food_images_update_own" on storage.objects
  for update to authenticated
  using (bucket_id = 'food-images' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "food_images_delete_own" on storage.objects;
create policy "food_images_delete_own" on storage.objects
  for delete to authenticated
  using (bucket_id = 'food-images' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Make the new tables visible to the Supabase API immediately
notify pgrst, 'reload schema';
