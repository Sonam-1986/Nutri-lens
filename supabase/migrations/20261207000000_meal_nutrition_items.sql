-- NutriLens migration 002: automatic nutrition (fibre, sugar, sodium + per-item breakdown).
-- Run AFTER 20261206000000_nutrilens_init.sql. Safe to re-run. Existing rows are kept.

alter table public.meals
  add column if not exists fibre numeric(6,1) not null default 0 check (fibre >= 0),
  add column if not exists sugar numeric(6,1) not null default 0 check (sugar >= 0),
  add column if not exists sodium numeric(8,1) not null default 0 check (sodium >= 0),
  add column if not exists items jsonb not null default '[]'::jsonb;

-- Existing RLS policies on public.meals already cover the new columns.

notify pgrst, 'reload schema';
