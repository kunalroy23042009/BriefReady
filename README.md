# BriefReady

BriefReady converts rough client project requests into evidence-backed draft briefs, checklists, and prioritized clarification questions.

Stack: React + TypeScript + Vite; FastAPI + Pydantic. The MVP uses transparent rule-based heuristics, not an LLM or external AI API. No database or request persistence is configured.

Run backend: `cd backend && pip install -r requirements.txt && uvicorn app.main:app --reload --port 8000`

Run frontend: `cd frontend && npm install && npm run dev`

See DEPLOYMENT.md and AI_DISCLOSURE.md. Human review is required; missing means not found in the supplied text, not rejected by the client.
