import re

VAGUE = {"modern": "Specify visual direction and references.", "simple": "Define included and excluded scope.", "easy": "Describe the user flow and usability criteria.", "quickly": "Specify a delivery date.", "asap": "Replace ASAP with a calendar date.", "soon": "Specify an expected date.", "user-friendly": "Define target users and usability outcomes.", "professional": "Provide brand guidelines or examples.", "best": "Define evaluation criteria.", "etc": "List remaining items explicitly."}
PATTERNS = {
"Pages and screens": r"\b(?:\d+|one|two|three|four|five)\s+(?:pages?|screens?)\b",
"Timeline": r"\b(?:by|before|on)\s+\w+(?:\s+\w+){0,2}\b|\bwithin\s+\d+\s+(?:days?|weeks?|months?)\b",
"Features": r"\b(?:login|sign\s?up|authentication|payment|checkout|search|booking|dashboard|contact form|blog|admin panel|notifications|upload|chat|integration|API)\b",
"Platform": r"\b(?:website|web app|mobile app|iOS|Android|desktop app|e-commerce|landing page)\b",
"Content and assets": r"\b(?:content|copy|text|images?|photos?|logo|branding|product descriptions?)\b",
"Technology": r"\b(?:React|Next\.js|Vue|Angular|Python|FastAPI|Django|Node(?:\.js)?|Express|WordPress|Shopify|Webflow)\b",
"Budget": r"(?:\bbudget\b|\$\s?\d[\d,]*|\bINR\s?\d[\d,]*|₹\s?\d[\d,]*)"}

def analyze_request(request: str) -> dict:
    original = request.strip()
    if len(original) < 12: raise ValueError("Please enter at least 12 characters.")
    if len(original) > 12000: raise ValueError("Please keep the request under 12,000 characters.")
    sentences = [s.strip() for s in re.split(r"(?<=[.!?])\s+|\n+", original) if s.strip()]
    confirmed, unclear, missing = [], [], []
    for category, pattern in PATTERNS.items():
        for sentence in sentences:
            m = re.search(pattern, sentence, re.I)
            if m: confirmed.append({"category": category, "status": "confirmed", "detail": sentence, "evidence": m.group(0), "reason": "Explicitly present in the supplied request."}); break
    for sentence in sentences:
        for term, advice in VAGUE.items():
            if re.search(r"\b" + re.escape(term) + r"\b", sentence, re.I): unclear.append({"category": "Vague wording", "status": "unclear", "detail": "The wording '" + term + "' is not objectively testable.", "evidence": sentence, "reason": advice})
    checks = [
      ("Scope and page list", bool(re.search(r"\b\d+\s+(?:pages?|screens?)\b|\b(?:home|about|contact|pricing|services)\s+page\b", original, re.I)), "Which exact pages or screens are included?"),
      ("Acceptance criteria", bool(re.search(r"\b(?:done when|definition of done|acceptance criteria|success criteria)\b", original, re.I)), "What must be true for the work to be accepted?"),
      ("Deadline", bool(re.search(PATTERNS["Timeline"], original, re.I)), "What is the target delivery date and review schedule?"),
      ("Content ownership", bool(re.search(r"\b(?:provide|supply|write|create)\b.{0,35}\b(?:content|copy|text|images?|photos?)\b", original, re.I)), "Who will provide final text and images?"),
      ("Budget", bool(re.search(PATTERNS["Budget"], original, re.I)), "Is there an agreed budget or range?"),
      ("Feedback and revisions", bool(re.search(r"\b(?:revision|feedback rounds?|review rounds?)\b", original, re.I)), "How many feedback or revision rounds are included?"),
      ("Deployment and handover", bool(re.search(r"\b(?:deploy|deployment|hosting|domain|handover|launch)\b", original, re.I)), "Who owns hosting, deployment, and handover?")]
    for label, present, question in checks:
        if not present: missing.append({"category": label, "status": "missing", "detail": label + " is not specified in the request.", "evidence": None, "reason": question})
    questions = list(dict.fromkeys([x["reason"] for x in missing + unclear]))[:8]
    brief = "\n".join(["# Project Brief (Draft)", "## Project overview", "To be confirmed — add a concise objective with the client.", "", "## Confirmed requirements"] + ["- " + x["detail"] for x in confirmed] + ["", "## Deliverables", "To be confirmed; do not treat inferred items as agreed scope.", "", "## Timeline", "To be confirmed.", "", "## Responsibilities", "To be confirmed unless explicitly stated above.", "", "## Definition of done", "To be confirmed with measurable acceptance criteria."])
    all_items = confirmed + unclear + missing
    score = round(100 * len(confirmed) / max(1, len(all_items)))
    return {"original_request": original, "items": all_items, "confirmed": confirmed, "unclear": unclear, "missing": missing, "questions": questions, "draft_brief": brief, "completeness_score": score, "method": "Transparent rule-based analysis; suggestions require human review and are not verified facts."}
