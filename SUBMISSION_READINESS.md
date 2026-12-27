# BriefReady — Competition Submission Readiness

This checklist maps the supplied event brief to evidence the team must prepare. It is a working checklist, not a claim that an event submission is complete. Confirm the official build window, stage applicability, deadline, participant format and any organiser-specific instructions before submitting.

## Round 1 — The Plan

- [ ] Problem definition: explain how incomplete chat/email requests create mismatched expectations, rework and scope disputes.
- [ ] Evidence: attach genuine interviews, observations, survey results or documented examples. Do not invent research or user quotes.
- [ ] Target users: freelancers and small teams receiving project requests through chat or email; describe their needs and working setting.
- [ ] Proposed solution and value proposition: show how BriefReady turns one pasted request into an evidence-backed editable brief.
- [ ] End-to-end workflow: paste request → extract evidence → classify confirmed/unclear/missing → flag vague wording and conflicts → draft brief/checklist → prepare client questions → edit/copy/save.
- [ ] Planned features: source-linked findings, original request view, scope-risk radar, prioritized questions, editable brief, checklist, version history and scope-change comparison.
- [ ] Technology and data sources: document React/Vite, FastAPI, Supabase Auth/Postgres/RLS, deterministic extraction, optional Groq/Gemini ambiguity review, and the data each service processes.
- [ ] Integrations: the product brief says no integrations are required. Disclose the infrastructure and optional model APIs actually used; do not claim third-party workflow integrations.
- [ ] Responsible design: privacy, access control/RLS, secret handling, prompt-injection resistance, exact-quote validation, human review and no fabricated confirmed facts.
- [ ] Development plan, role allocation and expected impact: record real owners, milestones and measurable expected outcomes.

## Round 2 — The Build

- [ ] Demonstrate a working deployed product using a realistic request.
- [ ] Show the original request alongside source-linked findings.
- [ ] Demonstrate Confirmed, Unclear and Missing classification; exact quotes for confirmed/unclear; explicit "To be confirmed" for missing details.
- [ ] Demonstrate vague-term and contradiction flags.
- [ ] Edit, copy and export the generated brief; copy prioritized questions.
- [ ] Demonstrate authentication and persistence by signing in, saving a brief, refreshing, and reopening it.
- [ ] Demonstrate the source-code repository and commit history.
- [ ] Include architecture and technical decision notes.
- [ ] List APIs, models, datasets, libraries, templates and external services actually used, including versions/licences where applicable.
- [ ] Record genuine user testing or structured feedback; mark unavailable evidence honestly.
- [ ] Record each member's actual contribution.

## Round 3 — The Finish

- [ ] Re-test the final deployed product and repository.
- [ ] Prepare a concise presentation/report: problem, users, solution, workflow, architecture, technology and impact.
- [ ] Include test results, reliability fixes and development evidence.
- [ ] Explain privacy, security, accessibility and human oversight.
- [ ] Disclose known limitations and a realistic future roadmap.
- [ ] Complete participant and contribution details in the official format.

## Judging rubric

### Round 1 — The Plan (100 points)

| Criterion | Points |
|---|---:|
| Understanding of the problem statement | 25 |
| Proposed solution | 25 |
| Technical plan | 20 |
| Originality of approach | 15 |
| Feasibility and scope | 15 |
| **Total** | **100** |

### Round 2 — The Build (100 points)

| Criterion | Points |
|---|---:|
| Core workflow runs end to end | 30 |
| Technical depth and reliability | 25 |
| Progress against the plan | 20 |
| The three improvements named by the team/event | 15 |
| Usability so far | 10 |
| **Total** | **100** |

### Round 3 — The Finish (100 points)

| Criterion | Points |
|---|---:|
| Completeness of the product | 25 |
| The three improvements delivered | 20 |
| Reliability under normal use | 20 |
| Usability and real-world fit | 20 |
| Documentation and roadmap | 15 |
| **Total** | **100** |

**Important:** the supplied brief does not identify what the "three improvements" are. The team must retrieve the exact three improvements it previously committed to (or obtain clarification from the organiser) and record them here before claiming progress.

## Submission integrity and event rules

- [ ] Confirm the official build window and preserve evidence of when meaningful work was completed.
- [ ] Separate pre-event research/planning from code or product work completed during the permitted window.
- [ ] Disclose reused code, templates, boilerplate and open-source components.
- [ ] Disclose AI assistance and significant AI-generated components. See [AI_DISCLOSURE.md](AI_DISCLOSURE.md).
- [ ] Verify all software licences and respect intellectual property and data-protection obligations.
- [ ] Confirm each participant belongs to only one team in the event.
- [ ] Use truthful participant details, working links and unmanipulated evidence.
- [ ] Submit every item required for the applicable stage before the official deadline.
- [ ] Ensure each member can explain their own contribution and relevant technical decisions.
- [ ] Follow organiser instructions and community guidelines; check eligibility and individual submission requirements.

## Current product boundary and known verification needs

BriefReady is an evidence-first brief drafting tool. Its core request-analysis workflow does not replace human client approval or event submission judgement. Missing decisions remain unresolved; model-generated ambiguity hints are accepted only when their quoted evidence exists verbatim in the request.

Before describing the deployment as production-ready, verify real email signup/confirmation, login, Google OAuth provider configuration and callback, password recovery, database persistence after refresh, RLS isolation between users, and the complete request-to-brief workflow on the deployed site. A passing automated build is not proof of those end-to-end behaviours.

## Evidence register

| Evidence item | Link / location | Owner | Status |
|---|---|---|---|
| Deployed product | https://briefready-a7ps.onrender.com | [Team member] | Verify |
| Source repository | https://github.com/kunalroy23042009/BriefReady | [Team member] | Available |
| User research | [Add real evidence] | [Owner] | Not supplied |
| Test report | [Add CI and manual test evidence] | [Owner] | In progress |
| Presentation/report | [Add final file] | [Owner] | Not supplied |
| Participant/contribution form | [Official format] | [Each member] | Not supplied |
| Three named improvements | [Insert exact commitments] | [Owner] | Needs clarification |
