from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware

from app.api import auth, documents, productivity
from app.core.config import get_settings
from app.core.database import Base, engine
from app.models import ActivityLog, Comment, Document, DocumentMember, Notification, SessionToken, User, Version, Workspace, WorkspaceMember

settings = get_settings()
app = FastAPI(title=settings.app_name, version="0.1.0")
local_dev_origin_regex = r"https?://(localhost|127\.0\.0\.1)(:\d+)?"

app.add_middleware(
    CORSMiddleware,
    allow_origins=[str(settings.frontend_origin)],
    allow_origin_regex=local_dev_origin_regex if settings.environment == "development" else None,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/api")
app.include_router(documents.router, prefix="/api")
app.include_router(productivity.router, prefix="/api")

rooms: dict[str, set[WebSocket]] = {}


@app.on_event("startup")
def create_sqlite_tables() -> None:
    if str(engine.url).startswith("sqlite"):
        Base.metadata.create_all(bind=engine)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/metrics")
def metrics() -> dict[str, int]:
    return {"active_document_rooms": len(rooms), "active_socket_connections": sum(len(room) for room in rooms.values())}


@app.websocket("/ws/documents/{document_id}")
async def document_socket(websocket: WebSocket, document_id: str) -> None:
    await websocket.accept()
    room = rooms.setdefault(document_id, set())
    room.add(websocket)
    await _broadcast(document_id, {"type": "presence.joined", "count": len(room)}, websocket)
    try:
        while True:
            message = await websocket.receive_json()
            await _broadcast(document_id, message, websocket)
    except WebSocketDisconnect:
        room.remove(websocket)
        await _broadcast(document_id, {"type": "presence.left", "count": len(room)}, websocket)


async def _broadcast(document_id: str, message: dict, sender: WebSocket) -> None:
    for peer in rooms.get(document_id, set()).copy():
        if peer is not sender:
            await peer.send_json(message)
