# BriefReady

BriefReady transforms an unstructured client request into an evidence-linked project brief, scope-risk review, clarification workflow, project blueprint and scope-change comparison.

## Current capabilities

- Email/password sign-up and sign-in through Supabase Auth.
- Persistent user profiles and a private project workspace.
- Save client requests, AI/rule-based analyses and generated briefs to PostgreSQL.
- Separate Confirmed, Unclear and Missing information with exact source evidence.
- Flag vague wording and possible contradictions in dates, budgets, page counts and platforms.
- Prioritize clarification questions and persist client answers.
- Generate source-backed tasks, acceptance criteria and milestones.
- Persist task completion, brief versions and approved scope baselines.
- Compare later client requests against an approved baseline and save comparison results.
- Restore the latest workspace, brief, tasks, answers and comparison after sign-in.
- Edit, copy and export briefs as Markdown.

## Product boundaries

- "Not repeated in new request" does not mean a requirement was removed or legally changed.
- Scope comparison is text-based and should be reviewed by a human.
- Acceptance criteria and milestone exit criteria are draft prompts; the client must confirm measurable acceptance conditions.
- The analysis is decision support, not a contract, legal opinion, quote or project-management system.

## Architecture

- Frontend: React, TypeScript and Vite.
- Backend: FastAPI and Pydantic.
- Identity and database: Supabase Auth + PostgreSQL.
- All application tables have Row Level Security (RLS); anonymous table privileges are revoked.
- Workspace membership roles govern access; owner/admin/editor/viewer/client roles are modelled.
- Project-linked records use composite foreign keys to prevent cross-workspace references.
- Backend AI endpoints validate Supabase access tokens with the Supabase Auth user endpoint.
- Deterministic extraction is authoritative for confirmed findings.
- Optional ambiguity review: Groq first, Gemini fallback, then rules-only if both are unavailable.
- AI observations are accepted only when their evidence quote occurs verbatim in the original request. AI cannot create confirmed facts.
- Pasted client text is treated as untrusted input by the AI analysis prompt.

## Data model

The Supabase schema includes `profiles`, `projects`, `project_members`, `client_requests`, `analyses`, `briefs`, `brief_versions`, `clarification_questions`, `clarification_answers`, `project_tasks`, `scope_approvals`, `scope_comparisons` and `audit_events`.

Schema migrations are stored in `supabase/migrations/` and applied to the BriefReady Supabase project.

## API

- `GET /api/health` — public health check.
- `POST /api/analyze` — analyze one request; requires `Authorization: Bearer <Supabase access token>`.
- `POST /api/compare-scope` — compare an approved brief with a new request; requires a valid Supabase access token.

Both text inputs are limited to 12,000 characters and must contain at least 12 characters.

## Local setup

Backend:
```bash
cd backend
pip install -r requirements.txt
# Configure backend environment variables (see backend/.env.example)
uvicorn app.main:app --reload --port 8000
```

Frontend:
```bash
cd frontend
npm install
# Copy .env.example to .env.local and fill in the public Supabase URL/key and API URL
npm run dev
```

Frontend variables:
- `VITE_API_URL`
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

Backend variables:
- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY`
- `ALLOWED_ORIGINS`
- `GROQ_API_KEY` (optional)
- `GEMINI_API_KEY` (optional)

Never expose Groq/Gemini keys or Supabase secret/service-role keys in frontend variables. The publishable key is intended for client use; RLS is the database security boundary.

## Tests

```bash
cd backend
PYTHONPATH=. pytest -q
```

GitHub Actions runs backend tests and the frontend production build on pushes and pull requests to `main`.

See `DEPLOYMENT.md` and `AI_DISCLOSURE.md`.
