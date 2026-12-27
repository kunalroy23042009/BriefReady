# AI disclosure

- Significant AI assistance was used to generate the initial project source and documentation.
- Libraries: React, React DOM, Vite, TypeScript, Lucide React, FastAPI, Pydantic, Uvicorn, Pytest, and HTTPX.
- BriefReady now supports Groq as the primary LLM provider and Gemini as a fallback, configured through backend-only environment variables.
- The LLM is used for ambiguity review and clarification questions. Its evidence quotes are checked against the original request before being accepted.
- Confirmed requirements remain sourced from deterministic rule-based matching; LLM output cannot create confirmed facts.
- If both providers are unavailable, the API returns the rule-based analysis.
- No custom model training or database persistence is used by this MVP.
- Users should avoid submitting confidential client information unless they have permission and understand the providers' data handling terms.
- Verify dependency licences and disclose genuine development dates/commits. Do not claim the work is entirely human-authored.
