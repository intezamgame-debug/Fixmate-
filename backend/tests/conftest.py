import os
import pytest
import requests

BASE_URL = os.environ.get("EXPO_PUBLIC_BACKEND_URL") or "https://service-connect-646.preview.emergentagent.com"
BASE_URL = BASE_URL.rstrip("/")


@pytest.fixture(scope="session")
def base_url():
    return BASE_URL


@pytest.fixture(scope="session")
def api():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


@pytest.fixture(scope="session")
def customer_auth(api):
    phone = "9999900001"
    api.post(f"{BASE_URL}/api/auth/send-otp", json={"phone": phone}, timeout=15)
    r = api.post(
        f"{BASE_URL}/api/auth/verify-otp",
        json={"phone": phone, "code": "123456", "role": "customer", "name": "TEST Customer"},
        timeout=15,
    )
    assert r.status_code == 200, r.text
    data = r.json()
    return {"token": data["token"], "user": data["user"], "headers": {"Authorization": f"Bearer {data['token']}", "Content-Type": "application/json"}}


@pytest.fixture(scope="session")
def provider_auth(api):
    phone = "9999900002"
    api.post(f"{BASE_URL}/api/auth/send-otp", json={"phone": phone}, timeout=15)
    r = api.post(
        f"{BASE_URL}/api/auth/verify-otp",
        json={"phone": phone, "code": "123456", "role": "provider", "name": "TEST Provider"},
        timeout=15,
    )
    assert r.status_code == 200, r.text
    data = r.json()
    return {"token": data["token"], "user": data["user"], "headers": {"Authorization": f"Bearer {data['token']}", "Content-Type": "application/json"}}
