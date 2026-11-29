import os
from ipaddress import ip_address
from time import monotonic, time

from starlette.requests import Request
from starlette.responses import JSONResponse

from .accounts import database

MINUTE = 60
DAY = 86_400
MAX_CLIENTS = 4096


def configured_limit(name: str, default: int) -> int:
    raw = os.getenv(name)
    if raw is None:
        return default
    try:
        limit = int(raw)
    except ValueError as error:
        raise ValueError(f"{name} must be a nonnegative integer") from error
    if limit < 0:
        raise ValueError(f"{name} must be a nonnegative integer")
    return limit


def client_key(request: Request) -> str:
    # Render's public Cloudflare ingress overwrites this header. Elsewhere, use the socket peer.
    if os.getenv("RENDER") == "true":
        forwarded = request.headers.get("CF-Connecting-IP")
        if forwarded:
            try:
                return str(ip_address(forwarded))
            except ValueError:
                pass
    return request.client.host if request.client else "unknown"


class ApiRateLimitMiddleware:
    def __init__(self, app):
        self.app = app
        self.api_limit = configured_limit("SPENDPILOT_API_REQUESTS_PER_MINUTE", 60)
        self.auth_limit = configured_limit("SPENDPILOT_AUTH_REQUESTS_PER_MINUTE", 10)
        self.chat_limit = configured_limit("SPENDPILOT_CHAT_REQUESTS_PER_MINUTE", 8)
        self.window = -1
        self.counts: dict[str, dict[str, int]] = {}

    async def __call__(self, scope, receive, send):
        path = scope.get("path", "").rstrip("/")
        method = scope.get("method")
        if (
            scope["type"] != "http" or method == "OPTIONS"
            or not path.startswith("/api/") or path == "/api/health"
        ):
            await self.app(scope, receive, send)
            return

        now = int(monotonic())
        window = now // MINUTE
        if window != self.window:
            self.window = window
            self.counts.clear()

        key = client_key(Request(scope))
        if key not in self.counts and len(self.counts) >= MAX_CLIENTS:
            key = "overflow"
        counts = self.counts.setdefault(key, {})
        limits = [("api", self.api_limit)]
        if method == "POST" and (path.startswith("/api/auth/") or path == "/api/invites/accept"):
            limits.append(("auth", self.auth_limit))
        if method == "POST" and path == "/api/chat/stream":
            limits.append(("chat", self.chat_limit))

        # No await between checking and updating the counters in the ASGI event loop.
        if any(counts.get(bucket, 0) >= limit for bucket, limit in limits):
            retry_after = MINUTE - now % MINUTE
            response = JSONResponse(
                {"detail": f"Too many requests. Try again in {retry_after} seconds."},
                status_code=429, headers={"Retry-After": str(retry_after), "Cache-Control": "no-store"},
            )
            await response(scope, receive, send)
            return
        for bucket, limit in limits:
            counts[bucket] = counts.get(bucket, 0) + 1
        await self.app(scope, receive, send)


def reserve_live_request(limit: int) -> bool:
    """Reserve a service-wide Live Agent slot in the current UTC day."""
    if limit == 0:
        return False
    day = int(time()) // DAY
    with database() as db:
        reservation = db.execute(
            """INSERT INTO live_request_quota (id, utc_day, used) VALUES (1, ?, 1)
               ON CONFLICT (id) DO UPDATE SET utc_day = excluded.utc_day,
                   used = CASE WHEN live_request_quota.utc_day = excluded.utc_day
                          THEN live_request_quota.used + 1 ELSE 1 END
               WHERE live_request_quota.utc_day < excluded.utc_day
                   OR (live_request_quota.utc_day = excluded.utc_day AND live_request_quota.used < ?)
               RETURNING used""",
            (day, limit),
        ).fetchone()
        return reservation is not None
