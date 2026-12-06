# NutriLens – PRD

## Original problem statement
Connect NutriLens directly to an existing Supabase project using the Supabase JS client (no Supabase MCP). Use Project URL + Publishable Key from env. Configure auth, Postgres tables, RLS, storage for food images. Create SQL migrations; test registration, login, saving & retrieving user data. No mock data / localStorage substitutes. Preserve existing project.

## User choices
- The user runs the SQL in the Supabase SQL editor themselves
- Email confirmation required before login
- Food photos private to the uploader

## Architecture
- React (CRA) talks to Supabase directly: `src/lib/supabase.js` (env: REACT_APP_SUPABASE_URL, REACT_APP_SUPABASE_PUBLISHABLE_KEY), data layer `src/lib/api.js`
- Migration: `/app/supabase/migrations/20261206000000_nutrilens_init.sql` (profiles, meals, new-user trigger, RLS, private `food-images` bucket where each user's files go in a folder named after their user ID)
- FastAPI/Mongo template backend is untouched and unused

## Implemented (2026-12-06)
- Sign up (with name) and log in, plus "check your email" screen with resend button, protected routes, log out
- Dashboard: daily calories and macros vs goals, date navigation, meal list with private signed photo links, add meal with photo upload, delete meal (also removes the photo)
- Goals page: name, diet preference, calorie and macro targets

## Verified
- Sign-up against the real Supabase project works (confirmation email sent)
- Log in for an unconfirmed user correctly returns email_not_confirmed
- NOT yet verified: saving and reading data, because the tables don't exist until the migration is run and there's no confirmed account yet

## Backlog
- P0: run the migration, confirm a test account, then test the full end-to-end flow
- P1: forgot-password flow, edit a meal
- P2: AI nutrition estimate from the photo, weekly trends chart
