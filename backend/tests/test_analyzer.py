from app.analyzer import analyze_request

def test_confirmed_has_evidence():
    r = analyze_request("Build a website with three pages and a login feature.")
    assert any(x["status"] == "confirmed" and x["evidence"] for x in r["items"])

def test_vague_term_is_unclear():
    r = analyze_request("Build a modern website for my shop.")
    assert any(x["status"] == "unclear" and "modern" in x["evidence"].lower() for x in r["items"])

def test_missing_is_not_fabricated():
    r = analyze_request("Build a website for my shop.")
    assert any(x["category"] == "Deadline" for x in r["missing"])
    assert all(x["evidence"] is None for x in r["missing"])
