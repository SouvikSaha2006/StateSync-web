import json
import os
import secrets
import sqlite3
import time
from collections import defaultdict
from contextlib import asynccontextmanager
from typing import Any, Dict, Set

from fastapi import FastAPI, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

DB_PATH = os.environ.get(
    "DB_PATH", os.path.join(os.path.dirname(__file__), "handoff.db")
)
HANDOFF_TTL_SECONDS = 15 * 60  # 15 minutes
TOKEN_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"


def _parse_allowed_origins() -> list[str]:
    raw = os.environ.get("ALLOWED_ORIGINS", "*").strip()
    if not raw or raw == "*":
        return ["*"]
    return [origin.strip().rstrip("/") for origin in raw.split(",") if origin.strip()]


def init_db() -> None:
    db_dir = os.path.dirname(DB_PATH)
    if db_dir:
        os.makedirs(db_dir, exist_ok=True)
    with sqlite3.connect(DB_PATH) as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS handoffs (
                token TEXT PRIMARY KEY,
                state_json TEXT NOT NULL,
                created_at REAL NOT NULL,
                expires_at REAL NOT NULL
            )
            """
        )
        conn.commit()


def generate_token(length: int = 6) -> str:
    return "".join(secrets.choice(TOKEN_ALPHABET) for _ in range(length))


class ConnectionManager:
    def __init__(self) -> None:
        self.rooms: Dict[str, Set[WebSocket]] = defaultdict(set)

    async def connect(self, session_id: str, websocket: WebSocket) -> None:
        await websocket.accept()
        self.rooms[session_id].add(websocket)

    def disconnect(self, session_id: str, websocket: WebSocket) -> None:
        room = self.rooms.get(session_id)
        if room and websocket in room:
            room.remove(websocket)
            if not room:
                self.rooms.pop(session_id, None)

    async def broadcast(
        self, session_id: str, message: str, sender: WebSocket
    ) -> None:
        room = list(self.rooms.get(session_id, set()))
        for peer in room:
            if peer is sender:
                continue
            try:
                await peer.send_text(message)
            except Exception:
                self.disconnect(session_id, peer)


manager = ConnectionManager()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    yield


app = FastAPI(
    title="StateSync Relay & Handoff Server",
    version="0.1.0",
    lifespan=lifespan,
)

allowed_origins = _parse_allowed_origins()
allow_wildcard = "*" in allowed_origins

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=not allow_wildcard,
    allow_methods=["*"],
    allow_headers=["*"],
)


class HandoffCreateRequest(BaseModel):
    state: Dict[str, Any]


@app.get("/")
def root() -> Dict[str, str]:
    return {"service": "StateSync Relay & Handoff Server", "status": "ok"}


@app.get("/health")
def health_check() -> Dict[str, str]:
    return {"status": "ok"}


@app.websocket("/ws/{session_id}")
async def websocket_endpoint(websocket: WebSocket, session_id: str) -> None:
    await manager.connect(session_id, websocket)
    try:
        while True:
            data = await websocket.receive_text()
            await manager.broadcast(session_id, data, sender=websocket)
    except WebSocketDisconnect:
        manager.disconnect(session_id, websocket)
    except Exception:
        manager.disconnect(session_id, websocket)


@app.post("/api/handoff")
def create_handoff(payload: HandoffCreateRequest) -> Dict[str, Any]:
    init_db()
    now = time.time()
    expires_at = now + HANDOFF_TTL_SECONDS
    token = generate_token(6)

    state_json = json.dumps(payload.state, separators=(",", ":"))
    with sqlite3.connect(DB_PATH) as conn:
        # Clean up expired tokens opportunistically
        conn.execute("DELETE FROM handoffs WHERE expires_at < ?", (now,))
        while conn.execute(
            "SELECT 1 FROM handoffs WHERE token = ?", (token,)
        ).fetchone():
            token = generate_token(6)
        conn.execute(
            "INSERT INTO handoffs (token, state_json, created_at, expires_at) VALUES (?, ?, ?, ?)",
            (token, state_json, now, expires_at),
        )
        conn.commit()

    return {
        "token": token,
        "url": f"/handoff/{token}",
        "expires_at": expires_at,
    }


@app.get("/api/handoff/{token}")
def get_handoff(token: str) -> Dict[str, Any]:
    init_db()
    now = time.time()
    normalized = token.strip().upper()

    with sqlite3.connect(DB_PATH) as conn:
        row = conn.execute(
            "SELECT token, state_json, created_at, expires_at FROM handoffs WHERE token = ?",
            (normalized,),
        ).fetchone()

    if not row:
        raise HTTPException(status_code=404, detail="Handoff token not found")

    stored_token, state_json, created_at, expires_at = row
    if expires_at < now:
        raise HTTPException(status_code=410, detail="Handoff token expired")

    return {
        "token": stored_token,
        "state": json.loads(state_json),
        "created_at": created_at,
        "expires_at": expires_at,
    }


if __name__ == "__main__":
    import uvicorn

    port = int(os.environ.get("PORT", "8000"))
    reload_enabled = os.environ.get("UVICORN_RELOAD", "false").lower() == "true"
    uvicorn.run("server:app", host="0.0.0.0", port=port, reload=reload_enabled)
