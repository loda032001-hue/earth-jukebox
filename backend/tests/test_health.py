"""Pruebas básicas de salud del servicio."""

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_root() -> None:
    response = client.get("/")
    assert response.status_code == 200
    assert response.json()["service"] == "earth-jukebox"


def test_health() -> None:
    response = client.get("/api/health")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert body["service"] == "earth-jukebox"
    assert body["version"] == "0.1.0"


def test_cors_allows_project_deploy_previews() -> None:
    origin = "https://deploy-preview-123--lovely-kringle-db5b09.netlify.app"
    response = client.get("/api/health", headers={"Origin": origin})
    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == origin


def test_cors_rejects_unrelated_netlify_sites() -> None:
    response = client.get(
        "/api/health",
        headers={"Origin": "https://deploy-preview-1--unrelated-site.netlify.app"},
    )
    assert response.status_code == 200
    assert "access-control-allow-origin" not in response.headers
