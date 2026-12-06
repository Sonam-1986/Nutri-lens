# NutriLens AI endpoints: auth guard (401 without / with invalid Supabase token)
import os
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")

CASES = [
    ("/api/nutrition/analyze", {"text": "2 roti and dal"}),
    ("/api/nutrition/scan", {"image_base64": "a" * 200}),
    ("/api/ai/diet-plan", {"targets": {"kcal": 2000}}),
    ("/api/ai/wellness-report", {"concerns": ["fatigue"]}),
]


@pytest.mark.parametrize("path,body", CASES)
def test_no_auth_401(path, body):
    r = requests.post(f"{BASE_URL}{path}", json=body, timeout=30)
    assert r.status_code == 401
    assert r.json()["detail"] == "Not signed in"


@pytest.mark.parametrize("path,body", CASES)
def test_fake_bearer_401(path, body):
    r = requests.post(f"{BASE_URL}{path}", json=body, headers={"Authorization": "Bearer a.b.c"}, timeout=30)
    assert r.status_code == 401
    assert "Session expired" in r.json()["detail"]


@pytest.mark.parametrize("path,body", CASES)
def test_non_bearer_scheme_401(path, body):
    r = requests.post(f"{BASE_URL}{path}", json=body, headers={"Authorization": "Basic abc"}, timeout=30)
    assert r.status_code == 401
