# BriefReady

BriefReady turns a client's raw project request into an evidence-backed draft brief, clarification questions, and a pre-kickoff checklist.

## Product principles

- Preserve the original request for side-by-side review.
- Separate Confirmed, Unclear, and Missing information.
- Attach source wording to findings; never invent a client commitment.
- Generate checklist entries only from source-backed confirmed requirements.
- Mark unresolved scope, ownership, dates, and acceptance criteria as **To be confirmed**.
- Keep the brief editable and exportable. Human review is required before sharing.

## Architecture

- Frontend: React, TypeScript, Vite.
- Backend: FastAPI, Pydantic.
- Analysis: deterministic rule-based extraction plus optional Groq-first / Gemini-fallback ambiguity review.
- If both AI providers are unavailable, deterministic analysis still returns.
- No database or request persistence is configured in this demo.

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
pytest -q
```

See `DEPLOYMENT.md` and `AI_DISCLOSURE.md`. Missing information means “not found in the supplied text”, not “rejected by the client”.
