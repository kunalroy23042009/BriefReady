# Render + Supabase deployment

## Frontend static site

- Root directory: `frontend`
- Build command: `npm install && npm run build`
- Publish directory: `dist`
- Required build variables:
  - `VITE_API_URL=https://YOUR-BACKEND.onrender.com`
  - `VITE_SUPABASE_URL=https://YOUR-PROJECT-REF.supabase.co`
  - `VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...`

## Backend web service

- Root directory: `backend`
- Build command: `pip install -r requirements.txt`
- Start command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- Health check: `/api/health`
- Required runtime variables:
  - `SUPABASE_URL`
  - `SUPABASE_PUBLISHABLE_KEY`
  - `ALLOWED_ORIGINS` (comma-separated exact frontend origins)
  - `GROQ_API_KEY` (optional)
  - `GEMINI_API_KEY` (optional)

Set secrets only in the Render service Environment page. Never put provider API keys, Supabase secret keys or service-role keys in frontend variables or source control.

## Supabase

- Apply the tracked SQL migrations in `supabase/migrations/` in version order.
- Enable and configure the desired email confirmation and password policies in Supabase Auth.
- Configure the production frontend URL in Supabase Auth URL Configuration (Site URL and allowed redirect URLs).
- Keep RLS enabled on all exposed tables. Never add a broad anonymous policy for private workspace data.

## Post-deploy verification

1. Confirm the backend `/api/health` endpoint returns `200`.
2. Confirm the frontend loads the Supabase sign-in page.
3. Sign up with an email address and confirm it if email confirmation is enabled.
4. Sign in and analyze a sample request.
5. Confirm a project, client request, analysis, brief, version, questions and tasks are persisted.
6. Refresh and sign in again; verify the latest workspace is restored.
7. Verify unauthenticated calls to `/api/analyze` and `/api/compare-scope` return `401`.
8. Run Supabase security checks and confirm no unintended anonymous table privileges or policies exist.
