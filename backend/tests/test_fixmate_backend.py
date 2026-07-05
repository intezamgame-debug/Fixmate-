"""FixMate backend API tests."""
import requests


def _no_mongo_id(obj):
    if isinstance(obj, dict):
        assert "_id" not in obj, f"Response contains _id: keys={list(obj.keys())}"
        for v in obj.values():
            _no_mongo_id(v)
    elif isinstance(obj, list):
        for i in obj:
            _no_mongo_id(i)


# ---------------------- Auth ----------------------
class TestAuth:
    def test_send_otp_returns_dev_code(self, api, base_url):
        r = api.post(f"{base_url}/api/auth/send-otp", json={"phone": "9998887777"}, timeout=15)
        assert r.status_code == 200
        data = r.json()
        assert data.get("success") is True
        assert data.get("dev_code") == "123456"

    def test_verify_otp_customer(self, api, base_url):
        phone = "9998887771"
        api.post(f"{base_url}/api/auth/send-otp", json={"phone": phone}, timeout=15)
        r = api.post(
            f"{base_url}/api/auth/verify-otp",
            json={"phone": phone, "code": "123456", "role": "customer", "name": "TEST C"},
            timeout=15,
        )
        assert r.status_code == 200
        data = r.json()
        assert "token" in data and isinstance(data["token"], str)
        u = data["user"]
        _no_mongo_id(u)
        assert u["role"] == "customer"
        assert u["phone"] == phone

    def test_verify_otp_provider_has_provider_fields(self, api, base_url):
        phone = "9998887772"
        api.post(f"{base_url}/api/auth/send-otp", json={"phone": phone}, timeout=15)
        r = api.post(
            f"{base_url}/api/auth/verify-otp",
            json={"phone": phone, "code": "123456", "role": "provider", "name": "TEST P"},
            timeout=15,
        )
        assert r.status_code == 200
        u = r.json()["user"]
        _no_mongo_id(u)
        assert u["role"] == "provider"
        assert "skills" in u
        assert "available" in u

    def test_verify_otp_invalid_code(self, api, base_url):
        phone = "9998887773"
        api.post(f"{base_url}/api/auth/send-otp", json={"phone": phone}, timeout=15)
        r = api.post(
            f"{base_url}/api/auth/verify-otp",
            json={"phone": phone, "code": "000000", "role": "customer"},
            timeout=15,
        )
        assert r.status_code == 400

    def test_me_with_token(self, api, base_url, customer_auth):
        r = requests.get(f"{base_url}/api/auth/me", headers=customer_auth["headers"], timeout=15)
        assert r.status_code == 200
        u = r.json()
        _no_mongo_id(u)
        assert u["id"] == customer_auth["user"]["id"]

    def test_me_without_token_401(self, base_url):
        r = requests.get(f"{base_url}/api/auth/me", timeout=15)
        assert r.status_code == 401

    def test_update_me(self, base_url, customer_auth):
        r = requests.put(
            f"{base_url}/api/auth/me",
            json={"name": "TEST Updated"},
            headers=customer_auth["headers"],
            timeout=15,
        )
        assert r.status_code == 200
        assert r.json()["name"] == "TEST Updated"

    def test_update_me_provider_available(self, base_url, provider_auth):
        r = requests.put(
            f"{base_url}/api/auth/me",
            json={"available": False},
            headers=provider_auth["headers"],
            timeout=15,
        )
        assert r.status_code == 200
        assert r.json()["available"] is False


# ---------------------- Catalog ----------------------
class TestCatalog:
    def test_categories(self, api, base_url):
        r = api.get(f"{base_url}/api/categories", timeout=15)
        assert r.status_code == 200
        data = r.json()
        _no_mongo_id(data)
        assert len(data) == 2
        ids = {c["id"] for c in data}
        assert ids == {"cat-electrician", "cat-plumber"}

    def test_services_all(self, api, base_url):
        r = api.get(f"{base_url}/api/services", timeout=15)
        assert r.status_code == 200
        data = r.json()
        _no_mongo_id(data)
        assert len(data) == 20

    def test_services_electrician(self, api, base_url):
        r = api.get(f"{base_url}/api/services?category_id=cat-electrician", timeout=15)
        assert r.status_code == 200
        data = r.json()
        assert len(data) == 10
        assert all(s["category_id"] == "cat-electrician" for s in data)

    def test_services_plumber(self, api, base_url):
        r = api.get(f"{base_url}/api/services?category_id=cat-plumber", timeout=15)
        assert r.status_code == 200
        assert len(r.json()) == 10

    def test_service_by_id(self, api, base_url):
        r = api.get(f"{base_url}/api/services/svc-01", timeout=15)
        assert r.status_code == 200
        s = r.json()
        _no_mongo_id(s)
        assert s["id"] == "svc-01"

    def test_service_not_found(self, api, base_url):
        r = api.get(f"{base_url}/api/services/svc-999", timeout=15)
        assert r.status_code == 404

    def test_offers(self, api, base_url):
        r = api.get(f"{base_url}/api/offers", timeout=15)
        assert r.status_code == 200
        data = r.json()
        _no_mongo_id(data)
        assert len(data) == 3


# ---------------------- Providers ----------------------
class TestProviders:
    def test_providers_all_sorted(self, api, base_url):
        r = api.get(f"{base_url}/api/providers", timeout=15)
        assert r.status_code == 200
        data = r.json()
        _no_mongo_id(data)
        assert len(data) == 8
        distances = [p["distance_km"] for p in data]
        assert distances == sorted(distances)

    def test_providers_plumber(self, api, base_url):
        r = api.get(f"{base_url}/api/providers?category_id=cat-plumber", timeout=15)
        assert r.status_code == 200
        data = r.json()
        assert len(data) == 4
        assert all(p["category_id"] == "cat-plumber" for p in data)

    def test_provider_by_id(self, api, base_url):
        r = api.get(f"{base_url}/api/providers/prv-01", timeout=15)
        assert r.status_code == 200
        assert r.json()["id"] == "prv-01"

    def test_provider_not_found(self, api, base_url):
        r = api.get(f"{base_url}/api/providers/prv-99", timeout=15)
        assert r.status_code == 404


# ---------------------- Bookings ----------------------
class TestBookings:
    def _book(self, base_url, headers, emergency=False, service_id="svc-01"):
        payload = {
            "service_id": service_id,
            "provider_id": "prv-01",
            "scheduled_at": "2026-02-01T10:00:00Z",
            "address": "TEST 123 Street",
            "description": "TEST booking",
            "photos": [],
            "emergency": emergency,
            "payment_method": "cash",
        }
        return requests.post(f"{base_url}/api/bookings", json=payload, headers=headers, timeout=15)

    def test_create_booking_normal_price(self, base_url, customer_auth):
        r = self._book(base_url, customer_auth["headers"], emergency=False, service_id="svc-01")
        assert r.status_code == 200
        b = r.json()
        _no_mongo_id(b)
        # svc-01 = House Wiring, 1500
        assert b["price"] == 1500
        assert b["status"] == "confirmed"
        assert b["emergency"] is False
        assert len(b["timeline"]) >= 1

    def test_create_booking_emergency_price_1_3x(self, base_url, customer_auth):
        r = self._book(base_url, customer_auth["headers"], emergency=True, service_id="svc-01")
        assert r.status_code == 200
        b = r.json()
        # 1500 * 1.3 = 1950
        assert b["price"] == 1950

    def test_create_booking_provider_forbidden(self, base_url, provider_auth):
        r = self._book(base_url, provider_auth["headers"])
        assert r.status_code == 403

    def test_create_booking_no_auth(self, base_url):
        r = requests.post(f"{base_url}/api/bookings", json={}, timeout=15)
        assert r.status_code == 401

    def test_bookings_mine_customer(self, base_url, customer_auth):
        # Ensure at least one booking exists
        self._book(base_url, customer_auth["headers"])
        r = requests.get(f"{base_url}/api/bookings/mine", headers=customer_auth["headers"], timeout=15)
        assert r.status_code == 200
        data = r.json()
        _no_mongo_id(data)
        assert isinstance(data, list)
        cid = customer_auth["user"]["id"]
        assert all(b["customer_id"] == cid for b in data)
        assert len(data) >= 1

    def test_bookings_available_provider(self, base_url, provider_auth, customer_auth):
        # Ensure at least one confirmed booking
        requests.post(
            f"{base_url}/api/bookings",
            json={
                "service_id": "svc-02",
                "provider_id": "prv-02",
                "scheduled_at": "2026-02-05T10:00:00Z",
                "address": "TEST addr",
                "description": "TEST desc",
                "photos": [],
                "emergency": False,
                "payment_method": "cash",
            },
            headers=customer_auth["headers"],
            timeout=15,
        )
        r = requests.get(f"{base_url}/api/bookings/available", headers=provider_auth["headers"], timeout=15)
        assert r.status_code == 200
        data = r.json()
        assert isinstance(data, list)
        assert all(b["status"] == "confirmed" for b in data)
        assert len(data) >= 1

    def test_bookings_available_customer_forbidden(self, base_url, customer_auth):
        r = requests.get(f"{base_url}/api/bookings/available", headers=customer_auth["headers"], timeout=15)
        assert r.status_code == 403

    def test_get_booking_by_id(self, base_url, customer_auth):
        c = self._book(base_url, customer_auth["headers"])
        bid = c.json()["id"]
        r = requests.get(f"{base_url}/api/bookings/{bid}", headers=customer_auth["headers"], timeout=15)
        assert r.status_code == 200
        assert r.json()["id"] == bid

    def test_booking_status_update_appends_timeline(self, base_url, customer_auth, provider_auth):
        c = self._book(base_url, customer_auth["headers"])
        bid = c.json()["id"]
        r = requests.put(
            f"{base_url}/api/bookings/{bid}/status",
            json={"status": "accepted"},
            headers=provider_auth["headers"],
            timeout=15,
        )
        assert r.status_code == 200
        updated = r.json()
        assert updated["status"] == "accepted"
        statuses = [t["status"] for t in updated["timeline"]]
        assert "accepted" in statuses


# ---------------------- Reviews ----------------------
class TestReviews:
    def test_create_and_list_review(self, base_url, customer_auth):
        # create booking first
        b = requests.post(
            f"{base_url}/api/bookings",
            json={
                "service_id": "svc-03",
                "provider_id": "prv-03",
                "scheduled_at": "2026-02-10T10:00:00Z",
                "address": "TEST",
                "description": "TEST",
                "photos": [],
                "emergency": False,
                "payment_method": "cash",
            },
            headers=customer_auth["headers"],
            timeout=15,
        ).json()
        r = requests.post(
            f"{base_url}/api/reviews",
            json={"booking_id": b["id"], "rating": 5, "comment": "TEST great"},
            headers=customer_auth["headers"],
            timeout=15,
        )
        assert r.status_code == 200
        rev = r.json()
        _no_mongo_id(rev)
        assert rev["rating"] == 5
        pid = b["provider_id"]

        r2 = requests.get(f"{base_url}/api/reviews/provider/{pid}", timeout=15)
        assert r2.status_code == 200
        data = r2.json()
        _no_mongo_id(data)
        assert any(x["booking_id"] == b["id"] for x in data)


# ---------------------- Admin ----------------------
class TestAdmin:
    def test_admin_stats(self, api, base_url):
        r = api.get(f"{base_url}/api/admin/stats", timeout=15)
        assert r.status_code == 200
        d = r.json()
        for k in ["customers", "providers", "bookings_total", "bookings_completed", "revenue"]:
            assert k in d


# ---------------------- Auth guards ----------------------
class TestAuthGuards:
    def test_bookings_mine_no_auth(self, base_url):
        assert requests.get(f"{base_url}/api/bookings/mine", timeout=15).status_code == 401

    def test_bookings_available_no_auth(self, base_url):
        assert requests.get(f"{base_url}/api/bookings/available", timeout=15).status_code == 401

    def test_invalid_token(self, base_url):
        r = requests.get(
            f"{base_url}/api/auth/me",
            headers={"Authorization": "Bearer invalid.token.here"},
            timeout=15,
        )
        assert r.status_code == 401
