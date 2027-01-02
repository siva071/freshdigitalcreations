"""Chat with the AI support agent (app/agent.py)."""
import time
from collections import defaultdict, deque
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import HTMLResponse
from pydantic import BaseModel, Field, model_validator
from sqlalchemy.orm import Session

from .. import agent
from ..config import GEMINI_API_KEY
from ..database import get_db
from ..deps import oauth2_scheme
from ..models import User
from ..security import decode_access_token

router = APIRouter(prefix="/api/chat", tags=["chat"])

LIMIT, WINDOW = 20, 300  # messages per visitor in 5 minutes. Counted by each server copy on its own.
TEST_PAGE = (Path(__file__).parent.parent / "chat_test.html").read_text(encoding="utf-8")
_seen: dict[str, deque] = defaultdict(deque)


class ChatIn(BaseModel):
    message: str = Field(default="", max_length=1000)
    approved: bool | None = None  # the answer to a "pending" reply
    chat_id: str | None = Field(default=None, pattern=r"^[A-Za-z0-9_-]{1,300}$")

    @model_validator(mode="after")
    def _one(self):
        if self.approved is None and not self.message.strip():
            raise ValueError("Please type a message")
        if self.approved is not None and not self.chat_id:
            raise ValueError("There is nothing to confirm")
        return self


def _limit(request: Request):
    who = request.headers.get("x-real-ip") or (request.client.host if request.client else "")
    now = time.monotonic()
    if len(_seen) > 5000:
        _seen.clear()
    times = _seen[who]
    while times and now - times[0] > WINDOW:
        times.popleft()
    if len(times) >= LIMIT:
        raise HTTPException(429, "Too many messages. Please wait a few minutes.")
    times.append(now)


@router.get("")
def chat_ready():
    return {"ready": bool(GEMINI_API_KEY)}


@router.get("/test", response_class=HTMLResponse, include_in_schema=False)
def chat_test_page():
    """A page to try the agent. Not linked from the website."""
    return HTMLResponse(TEST_PAGE, headers={"X-Robots-Tag": "noindex"})


@router.post("")
def chat(body: ChatIn, request: Request, token: str | None = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    """Reply: {chat_id, text}, or {chat_id, pending: [{name, details}]} when the customer must confirm first.
    Send the chat_id back with the next message, or with approved: true or false."""
    if not GEMINI_API_KEY:
        raise HTTPException(503, "The chat is not set up yet.")
    _limit(request)
    user_id = decode_access_token(token) if token else None
    user = db.get(User, user_id) if user_id else None
    user = user if user and user.is_active else None
    try:
        if body.approved is not None:
            return agent.decide(db, user, body.chat_id, body.approved)
        return agent.message(db, user, body.message.strip(), body.chat_id)
    except agent.AgentError as e:
        raise HTTPException(503, str(e))
