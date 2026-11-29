import hashlib
import hmac
import os
import re
import secrets
import sqlite3
import time
from contextlib import contextmanager
from pathlib import Path
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Response
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import Field, field_validator, model_validator

from .datasets import PRESET_BRANDS
from .models import BrandDataset, ChannelId, Money, Schema

router = APIRouter(prefix="/api")
bearer = HTTPBearer(auto_error=False)
DAY = 86_400
DEMO_EMAILS = {brand.id: f"{brand.id}@demo.spendpilot.invalid" for brand in PRESET_BRANDS}


def is_demo_user(email: str) -> bool:
    return email in DEMO_EMAILS.values()


def require_writable_account(user):
    if is_demo_user(user["email"]):
        raise HTTPException(403, "Demo accounts cannot make permanent workspace changes")


DDL = """
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY, email TEXT NOT NULL UNIQUE, password TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id), expires INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS workspaces (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, scenario TEXT
);
CREATE TABLE IF NOT EXISTS members (
    workspace_id TEXT NOT NULL REFERENCES workspaces(id),
    user_id INTEGER NOT NULL REFERENCES users(id),
    role TEXT NOT NULL CHECK(role IN ('owner', 'member')),
    PRIMARY KEY(workspace_id, user_id)
);
CREATE TABLE IF NOT EXISTS live_request_quota (
    id INTEGER PRIMARY KEY CHECK(id = 1), utc_day INTEGER NOT NULL, used INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS invitations (
    token_hash TEXT PRIMARY KEY, workspace_id TEXT NOT NULL REFERENCES workspaces(id),
    email TEXT NOT NULL, expires INTEGER NOT NULL, accepted INTEGER NOT NULL DEFAULT 0
);
"""


@contextmanager
def database():
    path = Path(os.getenv("SPENDPILOT_DB", str(Path(__file__).resolve().parents[1] / "data" / "spendpilot.sqlite3")))
    path.parent.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(path, timeout=10)
    connection.row_factory = sqlite3.Row
    try:
        connection.execute("PRAGMA foreign_keys = ON")
        connection.executescript(DDL)
        with connection:
            yield connection
    finally:
        connection.close()


class EmailInput(Schema):
    email: str = Field(max_length=254)

    @field_validator("email")
    @classmethod
    def validate_email(cls, value):
        value = value.strip().lower()
        if not re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]+", value):
            raise ValueError("Enter a valid email address")
        return value


class Credentials(EmailInput):
    password: str = Field(min_length=10, max_length=128)


class WorkspaceInput(Schema):
    name: str = Field(min_length=1, max_length=80, pattern=r"\S")


class InviteInput(Schema):
    token: str = Field(min_length=20, max_length=128)


class WorkspaceScenario(Schema):
    brand: BrandDataset
    liveSpendMap: dict[ChannelId, Money]
    imported: bool

    @model_validator(mode="after")
    def matching_channels(self):
        if self.liveSpendMap.keys() != {channel.id for channel in self.brand.channels}:
            raise ValueError("Spend must match the workspace channels")
        return self


def digest(token):
    return hashlib.sha256(token.encode()).hexdigest()


def password_hash(password, salt):
    return hashlib.scrypt(password.encode(), salt=salt, n=2**15, r=8, p=1, maxmem=64 * 1024 * 1024)


def issue_session(db, user_id, email):
    token = secrets.token_urlsafe(32)
    db.execute("DELETE FROM sessions WHERE expires <= ?", (int(time.time()),))
    db.execute("INSERT INTO sessions VALUES (?, ?, ?)", (digest(token), user_id, int(time.time()) + DAY))
    return {"token": token, "email": email, "demo": is_demo_user(email)}


def current_user(credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)]):
    if credentials is None:
        raise HTTPException(401, "Sign in to continue", headers={"WWW-Authenticate": "Bearer"})
    with database() as db:
        user = db.execute(
            """SELECT users.id, users.email FROM sessions JOIN users ON users.id = sessions.user_id
               WHERE token_hash = ? AND expires > ?""",
            (digest(credentials.credentials), int(time.time())),
        ).fetchone()
    if user is None:
        raise HTTPException(401, "Session expired. Sign in again.", headers={"WWW-Authenticate": "Bearer"})
    return user


User = Annotated[sqlite3.Row, Depends(current_user)]


def require_member(db, workspace_id, user_id):
    member = db.execute(
        """SELECT workspaces.id, name, scenario, role FROM members
           JOIN workspaces ON workspaces.id = members.workspace_id
           WHERE workspace_id = ? AND user_id = ?""", (workspace_id, user_id),
    ).fetchone()
    if member is None:
        raise HTTPException(404, "Workspace not found")
    return member


@router.post("/auth/signup", status_code=201)
def signup(body: Credentials):
    if is_demo_user(body.email):
        raise HTTPException(409, "This email is reserved for a demo account")
    salt = secrets.token_bytes(16)
    encoded = salt.hex() + ":" + password_hash(body.password, salt).hex()
    with database() as db:
        try:
            user = db.execute("INSERT INTO users (email, password) VALUES (?, ?)", (body.email, encoded))
        except sqlite3.IntegrityError:
            raise HTTPException(409, "An account already exists for this email") from None
        return issue_session(db, user.lastrowid, body.email)


@router.post("/auth/demo/{brand_id}")
def demo_login(brand_id: str):
    brand = next((preset for preset in PRESET_BRANDS if preset.id == brand_id), None)
    if brand is None:
        raise HTTPException(404, "Demo workspace not found")
    email = DEMO_EMAILS[brand.id]
    workspace_id = f"demo-{brand.id}"
    scenario = WorkspaceScenario(
        brand=brand, imported=False,
        liveSpendMap={channel.id: channel.currentSpend for channel in brand.channels},
    )
    with database() as db:
        # Demo identities have no password that can be used at the ordinary login endpoint.
        db.execute("INSERT OR IGNORE INTO users (email, password) VALUES (?, ?)", (email, "00" * 16 + ":" + "00" * 64))
        user_id = db.execute("SELECT id FROM users WHERE email = ?", (email,)).fetchone()["id"]
        db.execute("INSERT OR IGNORE INTO workspaces (id, name, scenario) VALUES (?, ?, ?)",
                   (workspace_id, brand.name, scenario.model_dump_json()))
        db.execute("INSERT OR IGNORE INTO members VALUES (?, ?, 'owner')", (workspace_id, user_id))
        return issue_session(db, user_id, email)


@router.post("/auth/login")
def login(body: Credentials):
    with database() as db:
        user = db.execute("SELECT * FROM users WHERE email = ?", (body.email,)).fetchone()
        salt, expected = user["password"].split(":") if user else ("00" * 16, "00" * 64)
        valid = hmac.compare_digest(password_hash(body.password, bytes.fromhex(salt)).hex(), expected)
        if not (user and valid) or is_demo_user(body.email):
            raise HTTPException(401, "Invalid email or password")
        return issue_session(db, user["id"], user["email"])


@router.post("/auth/logout", status_code=204)
def logout(user: User, credentials: Annotated[HTTPAuthorizationCredentials, Depends(bearer)]):
    with database() as db:
        db.execute("DELETE FROM sessions WHERE token_hash = ? AND user_id = ?", (digest(credentials.credentials), user["id"]))
    return Response(status_code=204)


@router.get("/workspaces")
def list_workspaces(user: User):
    with database() as db:
        return [dict(row) for row in db.execute(
            """SELECT workspaces.id, name, role FROM members
               JOIN workspaces ON workspaces.id = members.workspace_id
               WHERE user_id = ? ORDER BY name, id""", (user["id"],),
        )]


@router.post("/workspaces", status_code=201)
def create_workspace(body: WorkspaceInput, user: User):
    require_writable_account(user)
    workspace_id = secrets.token_hex(16)
    name = body.name.strip()
    with database() as db:
        db.execute("INSERT INTO workspaces (id, name) VALUES (?, ?)", (workspace_id, name))
        db.execute("INSERT INTO members VALUES (?, ?, 'owner')", (workspace_id, user["id"]))
    return {"id": workspace_id, "name": name, "role": "owner"}


@router.get("/workspaces/{workspace_id}/scenario", response_model=WorkspaceScenario | None)
def read_scenario(workspace_id: str, user: User):
    with database() as db:
        scenario = require_member(db, workspace_id, user["id"])["scenario"]
        return WorkspaceScenario.model_validate_json(scenario) if scenario else None


@router.put("/workspaces/{workspace_id}/scenario", status_code=204)
def write_scenario(workspace_id: str, body: WorkspaceScenario, user: User):
    require_writable_account(user)
    with database() as db:
        require_member(db, workspace_id, user["id"])
        db.execute("UPDATE workspaces SET scenario = ? WHERE id = ?", (body.model_dump_json(), workspace_id))
    return Response(status_code=204)


@router.get("/workspaces/{workspace_id}/members")
def members(workspace_id: str, user: User):
    with database() as db:
        require_member(db, workspace_id, user["id"])
        return [dict(row) for row in db.execute(
            """SELECT email, role FROM members JOIN users ON users.id = members.user_id
               WHERE workspace_id = ? ORDER BY role DESC, email""", (workspace_id,),
        )]


@router.post("/workspaces/{workspace_id}/invites", status_code=201)
def create_invite(workspace_id: str, body: EmailInput, user: User):
    require_writable_account(user)
    token = secrets.token_urlsafe(32)
    expires = int(time.time()) + 7 * DAY
    with database() as db:
        if require_member(db, workspace_id, user["id"])["role"] != "owner":
            raise HTTPException(403, "Only workspace owners can invite members")
        db.execute("INSERT INTO invitations (token_hash, workspace_id, email, expires) VALUES (?, ?, ?, ?)",
                   (digest(token), workspace_id, body.email, expires))
    return {"token": token, "expiresAt": expires}


@router.post("/invites/accept")
def accept_invite(body: InviteInput, user: User):
    require_writable_account(user)
    with database() as db:
        invite = db.execute(
            """UPDATE invitations SET accepted = 1
               WHERE token_hash = ? AND accepted = 0 AND expires > ? AND email = ?
               RETURNING workspace_id""", (digest(body.token), int(time.time()), user["email"]),
        ).fetchone()
        if invite is None:
            raise HTTPException(400, "Invitation is invalid, expired, already used, or for a different email")
        workspace_id = invite["workspace_id"]
        db.execute("INSERT OR IGNORE INTO members VALUES (?, ?, 'member')", (workspace_id, user["id"]))
        return {"workspaceId": workspace_id}
