"""Pruebas de autenticación."""

import pytest
from fastapi.testclient import TestClient

from app.core.config import settings
from app.main import app

client = TestClient(app)

SUPABASE_CONFIGURED = bool(settings.supabase_url and settings.supabase_anon_key)


@pytest.mark.skipif(SUPABASE_CONFIGURED, reason="Supabase configurado: flujo cubierto por integración manual")
def test_signup_without_supabase() -> None:
    r = client.post("/api/auth/signup", json={"email": "a@b.com", "password": "12345678"})
    assert r.status_code == 503


@pytest.mark.skipif(SUPABASE_CONFIGURED, reason="Supabase configurado: flujo cubierto por integración manual")
def test_favorites_without_supabase() -> None:
    r = client.get("/api/favorites", headers={"Authorization": "Bearer abc"})
    assert r.status_code == 503


def test_protected_endpoints_require_bearer_token() -> None:
    resource_id = "00000000-0000-0000-0000-000000000000"
    assert client.get("/api/auth/me").status_code == 401
    assert client.put("/api/auth/profile", json={"display_name": "Test"}).status_code == 401
    assert client.post("/api/auth/password", json={"password": "12345678"}).status_code == 401
    assert client.post("/api/auth/logout").status_code == 401
    assert client.get("/api/favorites").status_code == 401
    assert client.post("/api/favorites", json={"sound_id": resource_id}).status_code == 401
    assert client.delete(f"/api/favorites/{resource_id}").status_code == 401
    assert client.get("/api/compositions").status_code == 401
    assert client.post("/api/compositions", json={"name": "Prueba", "data": {}}).status_code == 401
    assert client.put(f"/api/compositions/{resource_id}", json={"name": "Prueba"}).status_code == 401
    assert client.delete(f"/api/compositions/{resource_id}").status_code == 401
