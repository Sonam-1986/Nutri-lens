# Preview env regression: backend reachable via preview URL and AI/nutrition endpoints reject missing/invalid auth
import os
import pytest
import requests

BASE_URL = (os.environ.get("REACT_APP_BACKEND_URL") or os.environ.get("preview_endpoint")).rstrip("/")

ENDPOINTS = ["/api/nutrition/analyze", "/api/nutrition/scan", "/api/ai/diet-plan"]


@pytest.mark.parametrize("path", ENDPOINTS)
def test_no_auth_401(path):
    r = requests.post(f"{BASE_URL}{path}", json={"text": "1 apple", "image_base64": "A" * 200}, timeout=30)
    assert r.status_code == 401, r.text


@pytest.mark.parametrize("path", ENDPOINTS)
def test_invalid_bearer_401(path):
    r = requests.post(f"{BASE_URL}{path}", json={"text": "1 apple", "image_base64": "A" * 200},
                      headers={"Authorization": "Bearer invalid.token.x"}, timeout=30)
    assert r.status_code == 401, r.text


@pytest.mark.parametrize("path", ENDPOINTS)
def test_undefined_bearer_401(path):
    # frontend sends "Bearer undefined" when no session exists
    r = requests.post(f"{BASE_URL}{path}", json={"text": "1 apple", "image_base64": "A" * 200},
                      headers={"Authorization": "Bearer undefined"}, timeout=30)
    assert r.status_code == 401, r.text


def test_root_ok():
    r = requests.get(f"{BASE_URL}/api/", timeout=30)
    assert r.status_code == 200
