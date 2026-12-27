# AI and development disclosure

- Significant AI assistance was used to generate and revise application source code, tests and documentation. The repository commit history records the implementation changes.
- Libraries include React, React DOM, Vite, TypeScript, Lucide React, FastAPI, Pydantic, Uvicorn, Pytest and HTTPX.
- BriefReady supports Groq as the primary LLM provider and Gemini as a fallback, configured through backend-only environment variables.
- When AI review is enabled, the submitted request text is sent to the configured LLM provider for ambiguity review. Do not submit confidential client information unless you have permission and have reviewed the provider's data-handling terms.
- The prompt treats client text as untrusted data. AI output is limited to ambiguity observations and clarification questions; it cannot create confirmed facts.
- AI evidence quotes are accepted only when the exact quote appears in the original request. Deterministic extraction remains authoritative for confirmed requirements.
- If both providers are unavailable, BriefReady returns its deterministic rule-based analysis.
- No custom model training, user accounts, database persistence or server-side request history is used in this MVP.
- Client answers, brief versions and scope approval state are currently held only in browser session memory.
- Verify all third-party dependency licences and disclose actual human and AI contributions accurately. Do not claim the work is entirely human-authored.
