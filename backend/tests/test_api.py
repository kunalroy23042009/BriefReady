import pytest\nfrom fastapi.testclient import TestClient
from app import main

client = TestClient(main.app)\n\n@pytest.fixture(autouse=True)\ndef mock_authenticated_user():\n    main.app.dependency_overrides[main.require_user] = lambda: {\"id\": \"test-user\"}\n    yield\n    main.app.dependency_overrides.clear()

def test_health_endpoint():
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"

def test_analyze_endpoint_returns_evidence(monkeypatch):
    async def no_ai(request, result):
        return result
    monkeypatch.setattr(main, "enrich_analysis", no_ai)
    response = client.post("/api/analyze", json={"request":"Build a website with a login feature."})
    assert response.status_code == 200
    data = response.json()
    assert data["confirmed"]
    assert data["scope_risks"]["level"] in {"low", "medium", "high"}

def test_compare_scope_endpoint_detects_additions():
    response = client.post("/api/compare-scope", json={
        "approved_brief":"Build a website with login.",
        "new_request":"Build a website with login and payment."
    })
    assert response.status_code == 200
    assert any("payment" in item["evidence"].casefold() for item in response.json()["added"])

def test_compare_scope_endpoint_validates_short_inputs():
    response = client.post("/api/compare-scope", json={
        "approved_brief":"short", "new_request":"also short"
    })
    assert response.status_code == 422
\n\ndef test_analyze_requires_authentication():\n    main.app.dependency_overrides.clear()\n    response = client.post("/api/analyze", json={"request":"Build a website with a login feature."})\n    assert response.status_code == 401\n