from datetime import UTC, datetime

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models import Notification, User, Workspace, WorkspaceMember
from app.schemas.api import AiRequest, AiResponse, NotificationRead, WorkspaceCreate, WorkspaceRead

router = APIRouter(tags=["productivity"])


@router.get("/notifications", response_model=list[NotificationRead])
def list_notifications(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> list[Notification]:
    return list(db.scalars(select(Notification).where(Notification.user_id == current_user.id).order_by(Notification.created_at.desc())))


@router.post("/notifications/{notification_id}/read")
def mark_notification_read(notification_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict[str, str]:
    notification = db.get(Notification, notification_id)
    if notification and notification.user_id == current_user.id:
        notification.read_at = datetime.now(UTC)
        db.commit()
    return {"message": "Notification updated"}


@router.get("/workspaces", response_model=list[WorkspaceRead])
def list_workspaces(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> list[Workspace]:
    return list(
        db.scalars(
            select(Workspace)
            .join(WorkspaceMember)
            .where(WorkspaceMember.user_id == current_user.id)
            .order_by(Workspace.created_at.desc())
        )
    )


@router.post("/workspaces", response_model=WorkspaceRead, status_code=201)
def create_workspace(payload: WorkspaceCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> Workspace:
    slug = payload.name.lower().strip().replace(" ", "-")
    workspace = Workspace(name=payload.name, slug=f"{slug}-{current_user.id.hex[:6]}")
    db.add(workspace)
    db.flush()
    db.add(WorkspaceMember(workspace_id=workspace.id, user_id=current_user.id, role="owner"))
    db.commit()
    db.refresh(workspace)
    return workspace


@router.post("/ai/assist", response_model=AiResponse)
def ai_assist(payload: AiRequest, current_user: User = Depends(get_current_user)) -> AiResponse:
    text = payload.text.strip()
    if payload.action == "summarize":
        result = f"Summary: {text[:240]}{'...' if len(text) > 240 else ''}"
    elif payload.action == "action_items":
        result = "Action items:\n- Confirm owners\n- Set due dates\n- Share the next draft"
    elif payload.action == "title":
        result = text.split(".")[0][:80] or "Untitled strategy memo"
    elif payload.action == "grammar":
        result = text.replace("  ", " ")
    elif payload.action == "expand":
        result = f"{text}\n\nAdditional context, rationale, risks, and measurable next steps can be added here."
    else:
        result = f"Rewrite: {text}"
    return AiResponse(action=payload.action, result=result)
