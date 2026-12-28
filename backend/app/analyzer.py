import re
from typing import Optional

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
    "intuitive": "Define observable usability expectations.",
    "fast": "Specify a measurable response or loading-time target.",
    "secure": "Specify security controls and acceptance criteria.",
    "scalable": "Specify expected users, traffic, and growth limits.",
}
PATTERNS = {
    "Pages and screens": r"\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s+(?:pages?|screens?)\b",
    "Timeline": r"\b(?:by|before|on|deadline is)\s+(?:(?:next\s+)?(?:mon|tues|wednes|thurs|fri|satur|sun)day|next\s+(?:week|month)|tomorrow|\d{1,2}(?:st|nd|rd|th)?(?:\s+[A-Za-z]+)?|(?:january|february|march|april|may|june|july|august|september|october|november|december)(?:\s+\d{1,2})?)\b|\bwithin\s+\d+\s+(?:days?|weeks?|months?)\b",
    "Features": r"\b(?:login|sign\s?up|authentication|payment|checkout|search|booking|dashboard|contact form|blog|admin panel|notifications|upload|chat|integration|API|filter|profile|subscription|analytics|calendar)\b",
    "Platform": r"\b(?:website|web app|mobile app|iOS|Android|desktop app|e-commerce|landing page)\b",
    "Content and assets": r"\b(?:content|copy|text|images?|photos?|logo|branding|product descriptions?)\b",
    "Technology": r"\b(?:React|Next\.js|Vue|Angular|Python|FastAPI|Django|Node(?:\.js)?|Express|WordPress|Shopify|Webflow)\b",
    "Budget": r"(?:\bbudget\b|\$\s?\d[\d,]*|\bINR\s?\d[\d,]*|₹\s?\d[\d,]*)",
    "Responsibilities": r"\b(?:we|client|customer|team|developer|designer|you)\s+(?:will|shall|must|should|is responsible for|are responsible for|provide|supply|write|create|approve|maintain|own)\b",
    "Constraints": r"\b(?:must not|cannot|can't|only|at least|no more than|maximum of|minimum of|excluding|without|limited to|mobile-friendly|responsive|accessible)\b",
    "Deliverables": r"\b(?:deliver|provide|create|build|develop|design|implement|launch|publish)\s+(?:a|an|the|\d+)\s+[^.,;!?\n]+",
    "Dates and duration": r"\b(?:\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?|\d{4}-\d{2}-\d{2}|\d+\s+(?:business\s+)?(?:days?|weeks?|months?))\b",
}
MISSING_CHECKS = [
    ("Project objective", r"\b(goal|objective|purpose|so that|to help)\b", "What is the primary business or user outcome?", "high"),
    ("Target users", r"\b(users?|customers?|audience|visitors|members)\b", "Who are the primary users and what do they need to accomplish?", "high"),
    ("Scope and page list", r"\b\d+\s+(?:pages?|screens?)\b|\b(?:home|about|contact|pricing|services)\s+page\b", "Which exact pages, screens and user flows are included?", "high"),
    ("Acceptance criteria", r"\b(?:done when|definition of done|acceptance criteria|success criteria|must pass)\b", "What measurable conditions must be met for acceptance?", "high"),
    ("Deadline", PATTERNS["Timeline"], "What is the target delivery date and review schedule?", "high"),
    ("Content ownership", r"\b(?:provide|supply|write|create)\b.{0,60}\b(?:content|copy|text|images?|photos?)\b", "Who supplies and approves final text, images and brand assets?", "medium"),
    ("Responsibilities and approvals", r"\b(?:we|client|customer|team|developer|designer|you)\s+(?:will|shall|must|should|is responsible for|are responsible for|provide|supply|write|create|approve|maintain|own)\b", "Who is responsible for each deliverable, review, approval and ongoing maintenance?", "medium"),
    ("Budget", PATTERNS["Budget"], "What is the approved budget or budget range?", "medium"),
    ("Feedback and revisions", r"\b(?:revision|feedback rounds?|review rounds?)\b", "How many review and revision rounds are included?", "medium"),
    ("Deployment and handover", r"\b(?:deploy|deployment|hosting|domain|handover|launch)\b", "Who owns hosting, deployment, domain, maintenance and handover?", "medium"),
    ("Integrations and data", r"\b(?:API|integration|CRM|payment gateway|database|import|export)\b", "Which external systems, data sources and integrations are required?", "medium"),
    ("Accessibility and security", r"\b(?:accessibility|WCAG|encryption|authentication|privacy|GDPR|security)\b", "What accessibility, privacy and security standards apply?", "medium"),
]
def _slug(value: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", value.casefold()).strip("-")
def _evidence_metadata(source: str, quote: Optional[str], category: str) -> dict:
    slug = _slug(category)
    if not quote:
        return {"finding_id": f"{slug}:missing", "evidence_start": None, "evidence_end": None}
    start = source.find(quote)
    if start < 0:
        return {"finding_id": f"{slug}:unmatched", "evidence_start": None, "evidence_end": None}
    return {"finding_id": f"{slug}:{start}", "evidence_start": start, "evidence_end": start + len(quote)}
def _sentences(source: str):
    return [s.strip() for s in re.split(r"(?<=[.!?])\s+|\n+", source.strip()) if s.strip()]
def _unique(items):
    seen, output = set(), []
    for item in items:
        key = item.strip().casefold()
        if key and key not in seen:
            seen.add(key); output.append(item.strip())
    return output
def _finding(source, category, status, detail, evidence=None, reason="", priority="medium"):
    return {"category": category, "status": status, "detail": detail, "evidence": evidence,
            "reason": reason, "priority": priority, **_evidence_metadata(source, evidence, category)}
NEGATABLE = {"Features", "Platform", "Technology", "Content and assets"}
def _scope_of(sentence, match):
    """'excluded', 'undecided' or 'included' for one match, judged within its clause."""
    before = re.split(r"[,;:]|\b(?:but|although|however)\b", sentence[:match.start()], flags=re.I)[-1]
    after = re.split(r"[,;:]|\b(?:but|and)\b", sentence[match.end():], flags=re.I)[0]
    if re.search(r"\b(?:not (?:yet )?(?:decided|ready|confirmed|finali[sz]ed)|undecided|tbd)\b", after, re.I):
        return "undecided"
    if (re.search(r"\b(?:no|not(?! only)|don't|doesn't|without|excluding|never)\b", before, re.I)
            or re.search(r"\b(?:not (?:needed|required|included)|excluded)\b", after, re.I)):
        return "excluded"
    return "included"
def _contradictions(source):
    found = []
    checks = [
        ("Deadline", PATTERNS["Timeline"]),
        ("Budget", r"(?:₹|\$|\bINR\s*)\s?\d[\d,]*"),
        ("Page count", r"\b\d+\s+pages?\b"),
    ]
    for label, pattern in checks:
        matches = list(re.finditer(pattern, source, re.I))
        values = list(dict.fromkeys(re.sub(r"^(?:by|before|on|deadline is)\s+", "", m.group(0).casefold()) for m in matches))
        if len(values) > 1:
            quotes = [m.group(0) for m in matches]
            found.append({"category": label, "status": "conflict",
                          "detail": f"Potentially conflicting {label.lower()} values were stated: " + " / ".join(quotes),
                          "evidence": quotes, "reason": "Ask the client which value is authoritative.",
                          "priority": "high", "finding_id": f"conflict-{_slug(label)}"})
    positive = re.search(r"\b(?:website|web app|mobile app)\b", source, re.I)
    negative = re.search(r"\b(?:no website|not a website|without a website)\b", source, re.I)
    if positive and negative:
        found.append({"category":"Platform","status":"conflict","detail":"The request both mentions and excludes a website.",
                      "evidence":[positive.group(0), negative.group(0)],"reason":"Confirm the intended delivery platform.",
                      "priority":"high","finding_id":"conflict-platform"})
    return found
def _risk_radar(confirmed, unclear, missing, contradictions):
    risks=[]
    for item in missing:
        level=item.get("priority","medium")
        risks.append({"risk":item["category"],"severity":level,"impact":item["reason"],
                      "recommendation":"Resolve this decision before committing scope or timeline.",
                      "source":None,"finding_id":item["finding_id"]})
    for item in unclear:
        risks.append({"risk":"Vague requirement","severity":"medium","impact":item["detail"],
                      "recommendation":item["reason"],"source":item["evidence"],"finding_id":item["finding_id"]})
    for item in contradictions:
        risks.append({"risk":"Conflicting requirement: "+item["category"],"severity":"high",
                      "impact":item["detail"],"recommendation":item["reason"],
                      "source":" / ".join(item["evidence"]),"finding_id":item["finding_id"]})
    rank={"high":0,"medium":1,"low":2}
    risks.sort(key=lambda x:rank.get(x["severity"],2))
    score=sum(3 if x["severity"]=="high" else 2 if x["severity"]=="medium" else 1 for x in risks)
    level="high" if score>=12 else "medium" if score>=5 else "low"
    return {"level":level,"score":score,"items":risks[:20]}
def _questions(missing, unclear, contradictions):
    output=[]
    for item in contradictions:
        output.append({"question":item["reason"],"priority":"high","reason":item["detail"],"source":item["evidence"]})
    for item in missing:
        output.append({"question":item["reason"],"priority":item["priority"],"reason":item["category"],"source":None})
    for item in unclear:
        output.append({"question":item["reason"],"priority":"medium","reason":item["detail"],"source":[item["evidence"]]})
    rank={"high":0,"medium":1,"low":2}
    output.sort(key=lambda x:rank.get(x["priority"],2))
    seen=set(); unique=[]
    for item in output:
        key=item["question"].casefold()
        if key not in seen: seen.add(key); unique.append(item)
    return unique[:15]
def _blueprint(confirmed, missing, unclear):
    tasks=[]
    seen=set()
    for item in confirmed:
        if item["category"] in ("Excluded scope","Budget","Responsibilities") or item["detail"] in seen:
            continue
        seen.add(item["detail"])
        tasks.append({"task":f"Implement/prepare: {item['detail']}","status":"confirmed",
                      "source":item["evidence"],"finding_id":item["finding_id"],
                      "acceptance_criteria":["Client confirms this requirement and its expected behaviour."],
                      "completed":False})
    if not tasks:
        tasks.append({"task":"Confirm the first concrete project deliverable","status":"to_confirm",
                      "source":None,"finding_id":"deliverable:missing",
                      "acceptance_criteria":["Client-approved deliverable is recorded."],"completed":False})
    decisions=[{"decision":x["category"],"status":"to_confirm","question":x["reason"]} for x in missing]
    decisions += [{"decision":x["detail"],"status":"to_confirm","question":x["reason"]} for x in unclear]
    return {"tasks":tasks,"milestones":[
        {"name":"Discovery and scope approval","exit_criteria":"Objective, users, scope, constraints and acceptance criteria approved."},
        {"name":"Build and review","exit_criteria":"Confirmed requirements implemented and reviewed against acceptance criteria."},
        {"name":"Launch and handover","exit_criteria":"Deployment, access, documentation and ownership confirmed."}],
        "unresolved_decisions":decisions}
def analyze_request(request: str, limit: int = 12000) -> dict:
    original=request.strip()
    if len(original)<12: raise ValueError("Please enter at least 12 characters.")
    if len(original)>limit: raise ValueError("Please keep the request under 12,000 characters.")
    sentences=_sentences(original); confirmed=[]; unclear=[]; missing=[]
    seen_confirmed=set()
    for category,pattern in PATTERNS.items():
        for sentence in sentences:
            for match in re.finditer(pattern,sentence,re.I):
                scope=_scope_of(sentence,match) if category in NEGATABLE else "included"
                if scope=="undecided":
                    continue
                label="Excluded scope" if scope=="excluded" else category
                marker=(label,match.group(0).casefold())
                if marker in seen_confirmed:
                    continue
                seen_confirmed.add(marker)
                confirmed.append(_finding(original,label,"confirmed",sentence,match.group(0),
                                          "Explicit wording found in the supplied request."))
    for sentence in sentences:
        for term,advice in VAGUE.items():
            match=re.search(r"\b"+re.escape(term)+r"\b",sentence,re.I)
            if match:
                unclear.append(_finding(original,"Vague wording","unclear",
                    f"The wording '{term}' is not objectively testable.",match.group(0),advice))
    for label,pattern,question,priority in MISSING_CHECKS:
        if not re.search(pattern,original,re.I):
            missing.append(_finding(original,label,"missing",f"{label} is not specified in the request.",
                                    None,question,priority))
    contradictions=_contradictions(original)
    questions=_questions(missing,unclear,contradictions)
    risks=_risk_radar(confirmed,unclear,missing,contradictions)
    blueprint=_blueprint(confirmed,missing,unclear)
    items=confirmed+unclear+missing
    coverage=round(100*len(confirmed)/max(1,len(items)))
    brief=["# Project Brief (Draft)","## Objective","To be confirmed with the client.","","## Confirmed requirements"]
    included={}; excluded={}
    for x in confirmed:
        (excluded if x["category"]=="Excluded scope" else included).setdefault(x["detail"],[]).append(f"“{x['evidence']}”")
    brief += [f"- {d} (source: {', '.join(q)})" for d,q in included.items()] or ["- No concrete requirements confirmed."]
    if excluded:
        brief += ["","## Excluded scope"]+[f"- Not included: {d}" for d in excluded]
    brief += ["","## Deliverables"]+[f"- {x['task']}" for x in blueprint["tasks"]]
    brief += ["","## Acceptance criteria"]+["- To be confirmed for each deliverable."]
    brief += ["","## Milestones"]+[f"- {x['name']}: {x['exit_criteria']}" for x in blueprint["milestones"]]
    brief += ["","## Open decisions"]+[f"- To be confirmed: {x['decision']}" for x in blueprint["unresolved_decisions"]]
    brief += ["","## Responsibilities","To be confirmed with the client.","","## Deployment and handover","To be confirmed."]
    return {"original_request":original,"items":items,"confirmed":confirmed,"unclear":unclear,"missing":missing,
            "contradictions":contradictions,"questions":[x["question"] for x in questions],
            "prioritized_questions":questions,"deliverables_checklist":blueprint["tasks"],
            "project_blueprint":blueprint,"draft_brief":"\n".join(brief),
            "completeness_score":coverage,"evidence_coverage":coverage,"scope_risks":risks,
            "method":"Evidence-first rules with exact source quotes. AI suggestions never become confirmed facts."}
def compare_scope(approved_brief: str, new_request: str) -> dict:
    if len(approved_brief.strip())<12 or len(new_request.strip())<12:
        raise ValueError("Both the approved brief and new request must contain at least 12 characters.")
    baseline=analyze_request(approved_brief, 50000); incoming=analyze_request(new_request)
    base={x["evidence"].casefold():x for x in baseline["confirmed"] if x.get("evidence") and x["category"] not in ("Excluded scope","Deliverables")}
    new={x["evidence"].casefold():x for x in incoming["confirmed"] if x.get("evidence") and x["category"] not in ("Excluded scope","Deliverables")}
    added=[{"requirement":v["detail"],"evidence":v["evidence"],"finding_id":v["finding_id"]} for k,v in new.items() if k not in base]
    retained=[{"requirement":v["detail"],"evidence":v["evidence"]} for k,v in new.items() if k in base]
    removed=[{"requirement":v["detail"],"evidence":v["evidence"]} for k,v in base.items() if k not in new]
    return {"added":added,"retained":retained,"not_repeated_in_new_request":removed,
            "change_risk":"high" if added else "low",
            "recommendation":"Review additions with the client and approve a revised scope before work begins." if added else "No new extracted requirement detected; verify that the new message is a complete scope update.",
            "notice":"This is a text-based comparison, not a legal determination or proof that an item was removed."}