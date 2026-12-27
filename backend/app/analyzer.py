import re

VAGUE = {
    "modern": "Specify visual direction and reference examples.",
    "simple": "Define included and excluded scope.",
    "easy": "Describe the user flow and usability criteria.",
    "quickly": "Specify a delivery date.",
    "asap": "Replace ASAP with a calendar date.",
    "soon": "Specify an expected date.",
    "user-friendly": "Define target users and usability outcomes.",
    "professional": "Provide brand guidelines or examples.",
    "best": "Define measurable evaluation criteria.",
    "etc": "List the remaining items explicitly.",
}
PATTERNS = {
    "Pages and screens": r"\b(?:\d+|one|two|three|four|five)\s+(?:pages?|screens?)\b",
    "Timeline": r"\b(?:by|before|on)\s+\w+(?:\s+\w+){0,2}\b|\bwithin\s+\d+\s+(?:days?|weeks?|months?)\b",
    "Features": r"\b(?:login|sign\s?up|authentication|payment|checkout|search|booking|dashboard|contact form|blog|admin panel|notifications|upload|chat|integration|API)\b",
    "Platform": r"\b(?:website|web app|mobile app|iOS|Android|desktop app|e-commerce|landing page)\b",
    "Content and assets": r"\b(?:content|copy|text|images?|photos?|logo|branding|product descriptions?)\b",
    "Technology": r"\b(?:React|Next\.js|Vue|Angular|Python|FastAPI|Django|Node(?:\.js)?|Express|WordPress|Shopify|Webflow)\b",
    "Budget": r"(?:\bbudget\b|\$\s?\d[\d,]*|\bINR\s?\d[\d,]*|₹\s?\d[\d,]*)",
}

MISSING_CHECKS = [
    ("Scope and page list", r"\b\d+\s+(?:pages?|screens?)\b|\b(?:home|about|contact|pricing|services)\s+page\b", "Which exact pages or screens are included?", "high"),
    ("Acceptance criteria", r"\b(?:done when|definition of done|acceptance criteria|success criteria)\b", "What must be true for the work to be accepted?", "high"),
    ("Deadline", PATTERNS["Timeline"], "What is the target delivery date and review schedule?", "high"),
    ("Content ownership", r"\b(?:provide|supply|write|create)\b.{0,45}\b(?:content|copy|text|images?|photos?)\b", "Who will provide final text and images?", "medium"),
    ("Budget", PATTERNS["Budget"], "Is there an agreed budget or range?", "medium"),
    ("Feedback and revisions", r"\b(?:revision|feedback rounds?|review rounds?)\b", "How many feedback or revision rounds are included?", "medium"),
    ("Deployment and handover", r"\b(?:deploy|deployment|hosting|domain|handover|launch)\b", "Who owns hosting, deployment, and handover?", "medium"),
]

def _evidence_metadata(source: str, quote: str | None, category: str) -> dict:
    """Return an exact, zero-based source span for a verbatim evidence quote."""
    slug = re.sub(r"[^a-z0-9]+", "-", category.casefold()).strip("-")
    if not quote:
        return {"finding_id": f"{slug}:missing", "evidence_start": None, "evidence_end": None}
    start = source.find(quote)
    if start < 0:
        return {"finding_id": f"{slug}:unmatched", "evidence_start": None, "evidence_end": None}
    return {"finding_id": f"{slug}:{start}", "evidence_start": start, "evidence_end": start + len(quote)}

def _unique(items):
    seen = set()
    output = []
    for item in items:
        key = item.strip().casefold()
        if key and key not in seen:
            seen.add(key)
            output.append(item.strip())
    return output

def analyze_request(request: str) -> dict:
    original = request.strip()
    if len(original) < 12:
        raise ValueError("Please enter at least 12 characters.")
    if len(original) > 12000:
        raise ValueError("Please keep the request under 12,000 characters.")

    sentences = [s.strip() for s in re.split(r"(?<=[.!?])\s+|\n+", original) if s.strip()]
    confirmed, unclear, missing = [], [], []

    for category, pattern in PATTERNS.items():
        for sentence in sentences:
            match = re.search(pattern, sentence, re.I)
            if match:
                confirmed.append({
                    "category": category, "status": "confirmed",
                    "detail": sentence, "evidence": match.group(0),
                    "reason": "Explicit wording found in the supplied request.",
                    **_evidence_metadata(original, match.group(0), category),
                })
                break

    for sentence in sentences:
        for term, advice in VAGUE.items():
            if re.search(r"\b" + re.escape(term) + r"\b", sentence, re.I):
                unclear.append({
                    "category": "Vague wording", "status": "unclear",
                    "detail": f"The wording '{term}' is not objectively testable.",
                    "evidence": sentence, "reason": advice,
                    **_evidence_metadata(original, sentence, "Vague wording"),
                })

    for label, pattern, question, priority in MISSING_CHECKS:
        if not re.search(pattern, original, re.I):
            missing.append({
                "category": label, "status": "missing",
                "detail": f"{label} is not specified in the request.",
                "evidence": None, "reason": question, "priority": priority,
                **_evidence_metadata(original, None, label),
            })

    priority_order = {"high": 0, "medium": 1, "low": 2}
    prioritized_questions = []
    for item in missing:
        prioritized_questions.append({
            "question": item["reason"],
            "priority": item.get("priority", "medium"),
            "reason": item["category"],
        })
    for item in unclear:
        prioritized_questions.append({
            "question": item["reason"],
            "priority": "medium",
            "reason": item["detail"],
        })
    prioritized_questions.sort(key=lambda x: priority_order.get(x["priority"], 2))
    prioritized_questions = prioritized_questions[:12]
    questions = _unique([q["question"] for q in prioritized_questions])

    # Only explicit, source-backed requirements become actionable checklist entries.
    deliverables_checklist = [
        {
            "task": f"Confirm and plan: {item['detail']}",
            "source": item["evidence"],
            "source_start": item.get("evidence_start"),
            "source_end": item.get("evidence_end"),
            "finding_id": item.get("finding_id"),
            "status": "confirmed",
            "completed": False,
        }
        for item in confirmed
    ]
    if not deliverables_checklist:
        deliverables_checklist.append({
            "task": "Confirm the project's first concrete deliverable with the client.",
            "source": None,
            "source_start": None,
            "source_end": None,
            "finding_id": "first-deliverable:missing",
            "status": "to_confirm",
            "completed": False,
        })

    brief_lines = [
        "# Project Brief (Draft)", "## Project overview",
        "To be confirmed — agree on the project objective with the client.",
        "", "## Confirmed requirements",
    ]
    brief_lines.extend([f"- {item['detail']} (Evidence: “{item['evidence']}”)" for item in confirmed] or ["- No concrete requirements could be confirmed from the supplied text."])
    brief_lines += [
        "", "## Deliverables",
        *[f"- {item['task']}" for item in deliverables_checklist],
        "", "## Unresolved decisions",
        *[f"- To be confirmed: {item['category']}" for item in missing],
        "", "## Timeline", "To be confirmed unless an explicit date or duration appears above.",
        "", "## Responsibilities", "To be confirmed with the client.",
        "", "## Definition of done", "To be confirmed using measurable acceptance criteria.",
    ]
    items = confirmed + unclear + missing
    evidence_coverage = round(100 * len(confirmed) / max(1, len(items)))
    high_risks = [x["category"] for x in missing if x.get("priority") == "high"]
    return {
        "original_request": original,
        "items": items,
        "confirmed": confirmed,
        "unclear": unclear,
        "missing": missing,
        "questions": questions,
        "prioritized_questions": prioritized_questions,
        "deliverables_checklist": deliverables_checklist,
        "draft_brief": "\n".join(brief_lines),
        "completeness_score": evidence_coverage,
        "evidence_coverage": evidence_coverage,
        "scope_risks": high_risks,
        "method": "Rule-based extraction. Confirmed facts are source-matched; suggestions are not client approvals.",
    }
