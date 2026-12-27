import pytest
from app.analyzer import analyze_request, compare_scope

def test_confirmed_findings_have_verbatim_evidence_and_offsets():
    request = "Build a website with three pages and a login feature."
    result = analyze_request(request)
    assert result["confirmed"]
    for item in result["confirmed"]:
        assert request[item["evidence_start"]:item["evidence_end"]] == item["evidence"]
        assert item["finding_id"]

def test_vague_terms_are_flagged_with_exact_source():
    request = "Build a modern website for my shop."
    result = analyze_request(request)
    item = next(x for x in result["unclear"] if "modern" in x["detail"])
    assert request[item["evidence_start"]:item["evidence_end"]] == item["evidence"]

def test_missing_facts_are_not_fabricated():
    result = analyze_request("Build a website for my shop.")
    assert result["missing"]
    assert all(x["evidence"] is None and x["evidence_start"] is None for x in result["missing"])

def test_questions_prioritize_high_impact_decisions():
    result = analyze_request("Build a website for my shop.")
    assert result["prioritized_questions"]
    assert result["prioritized_questions"][0]["priority"] == "high"

def test_conflicting_deadlines_are_detected():
    result = analyze_request("Build a website within 5 days. It must also be delivered within 20 days.")
    assert any(x["category"] == "Deadline" for x in result["contradictions"])

def test_conflicting_budgets_are_detected():
    result = analyze_request("Budget is ₹10,000. Later the budget is ₹20,000.")
    assert any(x["category"] == "Budget" for x in result["contradictions"])

def test_scope_radar_includes_high_priority_missing_decisions():
    result = analyze_request("Build a website for my shop.")
    assert result["scope_risks"]["items"]
    assert result["scope_risks"]["level"] in {"low", "medium", "high"}
    assert any(x["severity"] == "high" for x in result["scope_risks"]["items"])

def test_project_blueprint_contains_milestones_and_unresolved_decisions():
    result = analyze_request("Build a website with a login feature.")
    assert len(result["project_blueprint"]["milestones"]) == 3
    assert result["project_blueprint"]["unresolved_decisions"]
    assert result["deliverables_checklist"]

def test_blueprint_keeps_missing_decisions_unresolved():
    result = analyze_request("Build a website for my shop.")
    assert all(x["status"] == "confirmed" and x["source"] for x in result["deliverables_checklist"])
    assert any(x["status"] == "to_confirm" for x in result["project_blueprint"]["unresolved_decisions"])

def test_scope_comparison_detects_added_requirements():
    result = compare_scope(
        "Build a website with a login feature.",
        "Build a website with login and payment checkout."
    )
    assert result["added"]
    assert result["change_risk"] == "high"

def test_scope_comparison_reports_retained_requirements():
    result = compare_scope(
        "Build a website with login and payment.",
        "Build a website with login."
    )
    assert result["retained"]

def test_scope_comparison_does_not_claim_omitted_means_removed():
    result = compare_scope(
        "Build a website with login and payment.",
        "Build a website with login."
    )
    assert result["not_repeated_in_new_request"]
    assert "not a legal determination" in result["notice"]

def test_evidence_coverage_is_bounded():
    result = analyze_request("Build a website with three pages.")
    assert 0 <= result["evidence_coverage"] <= 100

@pytest.mark.parametrize("sample_text", ["short", ""])
def test_short_input_is_rejected(sample_text):
    with pytest.raises(ValueError):
        analyze_request(sample_text)

def test_oversized_input_is_rejected():
    with pytest.raises(ValueError):
        analyze_request("x" * 12001)

def test_compare_rejects_missing_inputs():
    with pytest.raises(ValueError):
        compare_scope("approved brief", "new request")


def test_vague_term_evidence_is_the_exact_term_not_whole_sentence():
    request = "Build a modern website for my shop."
    item = next(x for x in analyze_request(request)["unclear"] if "modern" in x["detail"])
    assert item["evidence"] == "modern"
    assert request[item["evidence_start"]:item["evidence_end"]] == "modern"


def test_explicit_responsibilities_are_extracted_with_source_evidence():
    request = "We will provide the logo and the client will approve the final content."
    result = analyze_request(request)
    responsibility = next(x for x in result["confirmed"] if x["category"] == "Responsibilities")
    assert responsibility["evidence"] in request
    assert request[responsibility["evidence_start"]:responsibility["evidence_end"]] == responsibility["evidence"]


def test_mobile_friendly_constraint_is_extracted():
    request = "Build a website and make it mobile-friendly."
    result = analyze_request(request)
    constraint = next(x for x in result["confirmed"] if x["category"] == "Constraints")
    assert constraint["evidence"] == "mobile-friendly"


def test_content_not_decided_is_a_missing_ownership_decision():
    result = analyze_request("Build a website. The website content is not decided yet.")
    assert any(x["category"] == "Content ownership" for x in result["missing"])
