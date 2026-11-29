import os
import tempfile
import unittest
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from unittest.mock import patch

from fastapi import FastAPI
from fastapi.testclient import TestClient
from starlette.middleware.cors import CORSMiddleware

from app import main, rate_limits


class RateLimitTests(unittest.TestCase):
    def test_rate_limit_has_cors_and_preserves_health_and_preflight(self):
        app = FastAPI()
        app.add_middleware(rate_limits.ApiRateLimitMiddleware)
        app.add_middleware(
            CORSMiddleware, allow_origins=["*"], allow_methods=["POST"],
            allow_headers=["Content-Type"], expose_headers=["Retry-After"],
        )

        @app.get("/api/health")
        def health():
            return {"status": "ok"}

        @app.get("/api/brands")
        @app.post("/api/auth/login")
        @app.post("/api/chat/stream")
        def action():
            return {"status": "ok"}

        with patch.dict(os.environ, {
            "RENDER": "true",
            "SPENDPILOT_AUTH_REQUESTS_PER_MINUTE": "1",
            "SPENDPILOT_CHAT_REQUESTS_PER_MINUTE": "1",
            "SPENDPILOT_API_REQUESTS_PER_MINUTE": "2",
        }), patch.object(rate_limits, "monotonic", return_value=61) as clock, TestClient(app) as client:
            headers = {"Origin": "https://example.test", "CF-Connecting-IP": "192.0.2.1"}
            self.assertEqual(client.post("/api/auth/login", headers=headers).status_code, 200)
            blocked = client.post("/api/auth/login", headers={**headers, "X-Forwarded-For": "192.0.2.7"})
            self.assertEqual(blocked.status_code, 429)
            self.assertEqual(blocked.headers["Retry-After"], "59")
            self.assertEqual(blocked.headers["Access-Control-Allow-Origin"], "*")
            self.assertIn("Retry-After", blocked.headers["Access-Control-Expose-Headers"])
            self.assertEqual(client.post("/api/chat/stream", headers=headers).status_code, 200)
            self.assertEqual(client.post("/api/chat/stream", headers=headers).status_code, 429)
            self.assertEqual(client.get("/api/brands", headers=headers).status_code, 429)
            self.assertEqual(client.get("/api/health", headers=headers).status_code, 200)
            preflight = client.options("/api/auth/login", headers={**headers, "Access-Control-Request-Method": "POST"})
            self.assertEqual(preflight.status_code, 200)
            other_ip = {**headers, "CF-Connecting-IP": "192.0.2.2"}
            self.assertEqual(client.post("/api/auth/login", headers=other_ip).status_code, 200)

            clock.return_value = 120
            self.assertEqual(client.post("/api/auth/login", headers=headers).status_code, 200)

    def test_atomic_daily_cap_resets_at_utc_midnight(self):
        with tempfile.TemporaryDirectory() as directory, patch.dict(os.environ, {
            "SPENDPILOT_DB": str(Path(directory) / "rate-test.sqlite3"),
        }), patch.object(rate_limits, "time", return_value=rate_limits.DAY - 1) as clock:
            with ThreadPoolExecutor(max_workers=4) as workers:
                admitted = list(workers.map(rate_limits.reserve_live_request, [2] * 8))
            self.assertEqual(sum(admitted), 2)
            self.assertFalse(rate_limits.reserve_live_request(2))

            clock.return_value = rate_limits.DAY
            self.assertTrue(rate_limits.reserve_live_request(2))
            self.assertTrue(rate_limits.reserve_live_request(2))
            self.assertFalse(rate_limits.reserve_live_request(2))

    def test_daily_cap_keeps_streaming_with_demo_engine(self):
        with tempfile.TemporaryDirectory() as directory, patch.dict(os.environ, {
            "SPENDPILOT_DB": str(Path(directory) / "rate-test.sqlite3"),
            "GEMINI_API_KEY": "test-only",
            "RENDER": "false",
        }), patch.object(main, "live_requests_per_day", 1), patch(
            "app.agent.create_agent", side_effect=RuntimeError("scripted failure"),
        ) as create_agent, TestClient(main.app) as client:
            account = client.post("/api/auth/signup", json={
                "email": "rate-test@example.test", "password": "test-password",
            }).json()
            headers = {"Authorization": f"Bearer {account['token']}"}
            workspace = client.post("/api/workspaces", headers=headers, json={"name": "Test"}).json()
            headers["X-Workspace-Id"] = workspace["id"]
            brand = client.get("/api/brands").json()[0]
            request = {
                "message": "Audit waste", "brand": brand,
                "liveSpendMap": {channel["id"]: channel["currentSpend"] for channel in brand["channels"]},
            }

            guest = client.post("/api/chat/stream", json=request)
            self.assertIn("requires a private workspace", guest.text)
            with patch.dict(os.environ, {"GEMINI_API_KEY": ""}):
                unconfigured = client.post("/api/chat/stream", headers=headers, json=request)
                self.assertEqual(unconfigured.status_code, 503)
                self.assertEqual(unconfigured.json()["detail"]["code"], "gemini_key_missing")
                create_agent.assert_not_called()

            self.assertIn("Gemini unavailable", client.post("/api/chat/stream", headers=headers, json=request).text)
            capped = client.post("/api/chat/stream", headers=headers, json=request)
            self.assertEqual(capped.status_code, 200)
            self.assertIn("Daily Live Agent limit reached", capped.text)
            self.assertIn("event: final", capped.text)
            create_agent.assert_called_once()
