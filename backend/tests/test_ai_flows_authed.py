# NutriLens authed AI flows: signup via Supabase, then analyze / diet-plan / wellness-report
import os
import time
import uuid
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
SB_URL = os.environ.get("REACT_APP_SUPABASE_URL")
SB_KEY = os.environ.get("REACT_APP_SUPABASE_PUBLISHABLE_KEY")


@pytest.fixture(scope="module")
def token():
    email = os.environ.get("NUTRI_TEST_EMAIL") or f"nutritest+{uuid.uuid4().hex[:8]}@example.com"
    pw = os.environ.get("NUTRI_TEST_PASSWORD") or "TestPass#2026"
    h = {"apikey": SB_KEY, "Content-Type": "application/json"}
    r = requests.post(f"{SB_URL}/auth/v1/token?grant_type=password", json={"email": email, "password": pw}, headers=h, timeout=20)
    if r.status_code != 200:
        r = requests.post(f"{SB_URL}/auth/v1/signup", json={"email": email, "password": pw, "data": {"full_name": "TEST_Nutri"}}, headers=h, timeout=20)
        print("signup", r.status_code, r.text[:300])
    tok = r.json().get("access_token")
    if not tok:
        pytest.skip(f"No session after signup (email confirmation?): {r.status_code} {r.text[:200]}")
    print("EMAIL", email)
    return tok


def _post(path, body, tok):
    t = time.time()
    r = requests.post(f"{BASE_URL}{path}", json=body, headers={"Authorization": f"Bearer {tok}"}, timeout=90)
    print(path, r.status_code, round(time.time() - t, 1), "s", r.text[:400])
    return r


def test_analyze(token):
    r = _post("/api/nutrition/analyze", {"text": "2 rotis and 1 bowl dal"}, token)
    assert r.status_code == 200
    items = r.json()["items"]
    assert len(items) >= 2
    assert all(i["found"] for i in items)


def test_analyze_unknown_food_no_crash(token):
    r = _post("/api/nutrition/analyze", {"text": "1 slice of blueberry cheesecake"}, token)
    assert r.status_code == 200
    assert isinstance(r.json()["items"], list)


def test_diet_plan(token):
    r = _post("/api/ai/diet-plan", {"targets": {"kcal": 2000, "protein": 80}, "diet_type": "vegetarian", "fitness_goal": "maintain"}, token)
    assert r.status_code == 200
    meals = r.json()["meals"]
    assert any(meals.values())


def test_wellness_report(token):
    r = _post("/api/ai/wellness-report", {"concerns": ["fatigue"], "diet_type": "vegetarian"}, token)
    assert r.status_code == 200
    assert r.json()["report"].get("overview")
