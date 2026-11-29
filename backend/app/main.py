import os
from pathlib import Path

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from fastapi.security import HTTPAuthorizationCredentials

from .accounts import bearer, current_user, database, is_demo_user, require_member, router

from .agent import stream_agent_response
from .datasets import PRESET_BRANDS
from .models import BrandDataset, ChatRequest
from .rate_limits import ApiRateLimitMiddleware, configured_limit, reserve_live_request

load_dotenv(Path(__file__).resolve().parents[1] / ".env")
app = FastAPI(title="SpendPilot API")
live_requests_per_day = configured_limit("SPENDPILOT_LIVE_REQUESTS_PER_DAY", 30)
app.include_router(router)
app.add_middleware(ApiRateLimitMiddleware)
app.add_middleware(
    CORSMiddleware, allow_origins=["*"], allow_methods=["GET", "POST", "PUT"],
    allow_headers=["Content-Type", "Authorization", "X-Workspace-Id"],
    expose_headers=["Retry-After"],
)


@app.get("/api/health")
def health():
    return {"status": "ok", "engine": "google-adk", "mode": "adk" if os.getenv("GEMINI_API_KEY", "").strip() else "offline"}


@app.get("/api/brands", response_model=list[BrandDataset])
def brands():
    return PRESET_BRANDS


def authorize_chat(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer),
    x_workspace_id: str | None = Header(default=None),
):
    if credentials or x_workspace_id:
        user = current_user(credentials)
        if not x_workspace_id:
            raise HTTPException(400, "Select a workspace to use Live Agent")
        with database() as db:
            require_member(db, x_workspace_id, user["id"])
        return not is_demo_user(user["email"])
    return False


@app.post("/api/chat/stream", responses={503: {"description": "Gemini API key is missing"}})
def chat(request: ChatRequest, allow_live: bool = Depends(authorize_chat)):
    offline_reason = None
    if allow_live and not os.getenv("GEMINI_API_KEY", "").strip():
        raise HTTPException(503, detail={
            "code": "gemini_key_missing",
            "message": "Live Agent requires a Gemini API key on the backend. Switch to Demo Mode to continue.",
        })
    if allow_live and not reserve_live_request(live_requests_per_day):
        allow_live = False
        offline_reason = "Daily Live Agent limit reached" if live_requests_per_day else "Live Agent is disabled"
    return StreamingResponse(
        stream_agent_response(request, allow_live=allow_live, offline_reason=offline_reason), media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )
