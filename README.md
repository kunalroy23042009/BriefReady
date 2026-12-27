# BriefReady

BriefReady transforms an unstructured client request into an evidence-linked project brief, scope-risk review, clarification workflow and change comparison.

## Current capabilities

- Preserve the original request and display it alongside analysis.
- Separate **Confirmed**, **Unclear** and **Missing** information.
- Link findings to exact source wording with zero-based source offsets and finding IDs.
- Flag vague wording and possible contradictions in dates, budgets, page counts and platform statements.
- Prioritize missing decisions and clarification questions.
- Produce a scope-risk radar with severity, impact and recommended next action.
- Generate a draft project blueprint with source-backed tasks, milestone exit criteria and unresolved decisions.
- Capture client answers and save brief versions within the current browser session.
- Compare a later client request against an approved brief to identify newly detected, retained and not-repeated requirements.
- Edit, copy and export the project brief as Markdown.

## Important product boundaries

- "Not repeated in new request" does **not** mean a requirement was removed or legally changed.
- Scope comparison is text-based and should be reviewed by a human.
- Acceptance criteria and milestone exit criteria are draft prompts; the client must confirm measurable acceptance conditions.
- Client answers, version history and the approved scope baseline are held in browser memory only. They disappear when the page session is reset or refreshed.
- No database persistence, user accounts, client portal, file uploads, voice intake or external project-management integrations are currently included.
- The analysis is decision support, not a contract, legal opinion, quote or project-management system.

## Architecture

- Frontend: React, TypeScript, Vite.
- Backend: FastAPI, Pydantic.
- Deterministic extraction is authoritative for confirmed findings.
- Optional ambiguity review: Groq first, Gemini fallback, then rules-only if both are unavailable.
- AI observations are accepted only when their evidence quote occurs verbatim in the original request. AI cannot create confirmed facts.
- Pasted client text is treated as untrusted input by the AI analysis prompt.
- No database or request persistence is configured in this demo.

## API

- `GET /api/health` — service health.
- `POST /api/analyze` — analyze one request. JSON body: `{"request":"..." }`.
- `POST /api/compare-scope` — compare an approved brief and a new request. JSON body: `{"approved_brief":"...","new_request":"..." }`.

Both text inputs are limited to 12,000 characters and must contain at least 12 characters.

## Run locally

Backend:
```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Frontend:
```bash
cd frontend
npm install
npm run dev
```

Set `VITE_API_URL` to the backend origin for a separately hosted frontend. Configure `GROQ_API_KEY` and `GEMINI_API_KEY` only in the backend environment; never expose provider keys in frontend variables.

## Tests

```bash
cd backend
PYTHONPATH=. pytest -q
```

GitHub Actions runs the backend tests and frontend production build on pushes and pull requests to `main`.

See `DEPLOYMENT.md` and `AI_DISCLOSURE.md`. Missing information means "not found in the supplied text", not "rejected by the client".
