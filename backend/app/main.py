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

load_dotenv(Path(__file__).resolve().parents[1] / ".env")
app = FastAPI(title="SpendPilot API")
app.include_router(router)
app.add_middleware(
    CORSMiddleware, allow_origins=["*"], allow_methods=["GET", "POST", "PUT"],
    allow_headers=["Content-Type", "Authorization", "X-Workspace-Id"]
)


@app.get("/api/health")
def health():
    return {"status": "ok", "engine": "google-adk", "mode": "adk" if os.getenv("GEMINI_API_KEY") else "offline"}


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


@app.post("/api/chat/stream")
async def chat(request: ChatRequest, allow_live: bool = Depends(authorize_chat)):
    return StreamingResponse(
        stream_agent_response(request, allow_live=allow_live), media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )
