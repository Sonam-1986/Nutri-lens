# Smoke tests: backend root API + health (health only reachable internally; ingress routes non-/api to frontend)
import os
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")


def test_api_root_hello_world():
    r = requests.get(f"{BASE_URL}/api/", timeout=15)
    assert r.status_code == 200
    assert r.json() == {"message": "Hello World"}


def test_health_internal():
    r = requests.get("http://localhost:8001/health", timeout=10)
    assert r.status_code == 200
    assert r.json().get("status") == "ok"
