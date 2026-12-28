from app.analyzer import analyze_request, compare_scope

def test_negated_features_are_excluded():
    r = analyze_request("We do not need a blog or payment.")
    assert {x["category"] for x in r["confirmed"]} == {"Excluded scope"}

def test_undecided_content_not_confirmed():
    r = analyze_request("The website content is not decided yet.")
    assert not any(x["category"] == "Content and assets" for x in r["confirmed"])

def test_one_task_per_sentence():
    assert len(analyze_request("Build a modern website quickly")["deliverables_checklist"]) == 1

def test_conflicting_deadlines():
    r = analyze_request("Deliver on Friday. Deadline is 5 January.")
    assert any(c["category"] == "Deadline" for c in r["contradictions"])

def test_compare_only_reports_new_feature():
    c = compare_scope("Build a website with login.", "Build a website with login and payment.")
    assert [x["evidence"] for x in c["added"]] == ["payment"]