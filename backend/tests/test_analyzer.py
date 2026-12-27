from app.analyzer import analyze_request

def test_confirmed_has_evidence():
    result = analyze_request("Build a website with three pages and a login feature.")
    assert any(item["status"] == "confirmed" and item["evidence"] for item in result["items"])

def test_vague_term_is_unclear():
    result = analyze_request("Build a modern website for my shop.")
    assert any(item["status"] == "unclear" and "modern" in item["evidence"].lower() for item in result["items"])

def test_missing_is_not_fabricated():
    result = analyze_request("Build a website for my shop.")
    assert any(item["category"] == "Deadline" for item in result["missing"])
    assert all(item["evidence"] is None for item in result["missing"])

def test_checklist_uses_only_confirmed_evidence():
    result = analyze_request("Build a website with a login feature.")
    assert result["deliverables_checklist"]
    assert all(task["status"] == "confirmed" and task["source"] for task in result["deliverables_checklist"])

def test_questions_are_prioritized():
    result = analyze_request("Build a website for my shop.")
    assert result["prioritized_questions"]
    assert result["prioritized_questions"][0]["priority"] == "high"

def test_evidence_coverage_is_bounded():
    result = analyze_request("Build a website with three pages.")
    assert 0 <= result["evidence_coverage"] <= 100

def test_input_length_validation():
    import pytest
    with pytest.raises(ValueError):
        analyze_request("short")
