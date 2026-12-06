# NutriLens – Your Personal AI Nutrition & Wellness Companion

React (CRA + Tailwind + shadcn) frontend talking **directly to Supabase** (Auth, Postgres with RLS, Storage) via `@supabase/supabase-js`,
plus a small FastAPI backend that keeps AI keys server-side (meal-text parsing, photo scanning, diet plans, wellness reports).

## Environment variables
See `frontend/.env.example` and `backend/.env.example`.

| Where | Key | Purpose |
|---|---|---|
| frontend | `REACT_APP_SUPABASE_URL`, `REACT_APP_SUPABASE_PUBLISHABLE_KEY` | Supabase client (browser-safe) |
| frontend | `REACT_APP_BACKEND_URL` | FastAPI base URL |
| backend | `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` | verify user sessions, read the food database with the user's token |
| backend | `EMERGENT_LLM_KEY` | AI text + vision |
| backend | `USDA_API_KEY` | USDA FoodData Central fallback (free key: https://fdc.nal.usda.gov/api-key-signup) |

## Database setup (Supabase SQL Editor, run in order)
1. `supabase/migrations/20261206000000_nutrilens_init.sql` – profiles, meals, RLS, private `food-images` bucket
2. `supabase/migrations/20261207000000_meal_nutrition_items.sql` – fibre/sugar/sodium + per-food items on meals
3. `supabase/migrations/20261208000000_nutrilens_platform.sql` – full platform tables, admin role, 71-food seed
   (regenerate with `python3 scripts/gen_platform_migration.py` after editing `backend/nutrition_data.py`)

Make someone an admin: `update public.profiles set is_admin = true where id = (select id from auth.users where email = 'you@example.com');`

Auth settings: enable email confirmations; add your site URL and `<site>/reset-password` to Auth → URL Configuration → Redirect URLs.

## How nutrition is calculated
AI only splits text/photos into foods + portions. All numbers come from the `food_items` table (USDA SR Legacy, IFCT 2017,
standard Indian recipe estimates – source shown per food) or live USDA FoodData Central. Unknown foods are shown as
"estimate unavailable" – values are never invented.

## Deployment
Use Emergent Deploy (or any host): build the frontend with the env vars above, run `uvicorn server:app` for the backend,
and keep the Supabase migrations applied in the production project.
