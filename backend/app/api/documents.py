from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models import ActivityLog, Comment, Document, DocumentMember, Notification, PermissionLevel, User, Version
from app.schemas.api import ActivityRead, CommentCreate, CommentRead, DocumentCreate, DocumentRead, DocumentUpdate, ShareInvite, VersionRead

router = APIRouter(prefix="/documents", tags=["documents"])


def _membership(db: Session, document_id: UUID, user_id: UUID) -> DocumentMember | None:
    return db.scalar(
        select(DocumentMember).where(
            DocumentMember.document_id == document_id,
            DocumentMember.user_id == user_id,
        )
    )


def _read_model(document: Document, permission: PermissionLevel) -> DocumentRead:
    data = DocumentRead.model_validate(document)
    data.permission = permission
    return data


@router.get("", response_model=list[DocumentRead])
def list_documents(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> list[DocumentRead]:
    rows = db.execute(
        select(Document, DocumentMember.permission)
        .join(DocumentMember)
        .where(DocumentMember.user_id == current_user.id, Document.trashed_at.is_(None))
        .order_by(Document.updated_at.desc())
    ).all()
    return [_read_model(document, permission) for document, permission in rows]


@router.get("/search", response_model=list[DocumentRead])
def search_documents(
    q: str = "",
    workspace_id: UUID | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[DocumentRead]:
    query = (
        select(Document, DocumentMember.permission)
        .join(DocumentMember)
        .where(DocumentMember.user_id == current_user.id, Document.trashed_at.is_(None))
    )
    if q:
        query = query.where(Document.title.ilike(f"%{q}%"))
    if workspace_id:
        query = query.where(Document.workspace_id == workspace_id)
    rows = db.execute(query.order_by(Document.updated_at.desc())).all()
    return [_read_model(document, permission) for document, permission in rows]


@router.post("", response_model=DocumentRead, status_code=201)
def create_document(payload: DocumentCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> DocumentRead:
    document = Document(
        title=payload.title,
        workspace_id=payload.workspace_id,
        tags=payload.tags,
        content={"type": "doc", "content": [{"type": "paragraph", "content": [{"type": "text", "text": "Start your next polished document here."}]}]},
    )
    db.add(document)
    db.flush()
    db.add(DocumentMember(document_id=document.id, user_id=current_user.id, permission=PermissionLevel.owner))
    db.add(ActivityLog(document_id=document.id, actor_id=current_user.id, action="document.created", detail=payload.title))
    db.commit()
    db.refresh(document)
    return _read_model(document, PermissionLevel.owner)


@router.get("/{document_id}/versions", response_model=list[VersionRead])
def list_versions(document_id: UUID, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> list[Version]:
    if not _membership(db, document_id, current_user.id):
        raise HTTPException(status_code=404, detail="Document not found")
    return list(db.scalars(select(Version).where(Version.document_id == document_id).order_by(Version.created_at.desc())))


@router.get("/{document_id}/activity", response_model=list[ActivityRead])
def list_activity(document_id: UUID, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> list[ActivityLog]:
    if not _membership(db, document_id, current_user.id):
        raise HTTPException(status_code=404, detail="Document not found")
    return list(db.scalars(select(ActivityLog).where(ActivityLog.document_id == document_id).order_by(ActivityLog.created_at.desc())))


@router.get("/{document_id}", response_model=DocumentRead)
def get_document(document_id: UUID, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> DocumentRead:
    document = db.get(Document, document_id)
    membership = _membership(db, document_id, current_user.id)
    if not document or (not document.is_public and not membership):
        raise HTTPException(status_code=404, detail="Document not found")
    return _read_model(document, membership.permission if membership else PermissionLevel.viewer)


@router.patch("/{document_id}", response_model=DocumentRead)
def update_document(
    document_id: UUID,
    payload: DocumentUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DocumentRead:
    document = db.get(Document, document_id)
    membership = _membership(db, document_id, current_user.id)
    if not document or not membership or membership.permission not in {PermissionLevel.owner, PermissionLevel.editor}:
        raise HTTPException(status_code=403, detail="Editor access required")
    if payload.title is not None:
        document.title = payload.title
    if payload.content is not None:
        document.content = payload.content
        db.add(Version(document_id=document.id, author_id=current_user.id, content=payload.content, change_summary="Autosaved edit"))
    if payload.is_public is not None and membership.permission == PermissionLevel.owner:
        document.is_public = payload.is_public
    db.add(ActivityLog(document_id=document.id, actor_id=current_user.id, action="document.edited", detail=document.title))
    db.commit()
    db.refresh(document)
    return _read_model(document, membership.permission)


@router.post("/{document_id}/share")
def share_document(
    document_id: UUID,
    payload: ShareInvite,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    membership = _membership(db, document_id, current_user.id)
    invitee = db.scalar(select(User).where(User.email == payload.email.lower()))
    if not membership or membership.permission != PermissionLevel.owner:
        raise HTTPException(status_code=403, detail="Owner access required")
    if not invitee:
        raise HTTPException(status_code=404, detail="Invitee must register first")
    existing = _membership(db, document_id, invitee.id)
    if existing:
        existing.permission = payload.permission
    else:
        db.add(DocumentMember(document_id=document_id, user_id=invitee.id, permission=payload.permission))
    db.add(Notification(user_id=invitee.id, title="Document shared", body=f"{current_user.name} shared a document with you."))
    db.add(ActivityLog(document_id=document_id, actor_id=current_user.id, action="document.shared", detail=payload.email))
    db.commit()
    return {"message": "Share settings updated"}


@router.get("/{document_id}/comments", response_model=list[CommentRead])
def list_comments(document_id: UUID, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> list[Comment]:
    membership = _membership(db, document_id, current_user.id)
    document = db.get(Document, document_id)
    if not document or (not document.is_public and not membership):
        raise HTTPException(status_code=404, detail="Document not found")
    return list(db.scalars(select(Comment).where(Comment.document_id == document_id).order_by(Comment.created_at.asc())))


@router.post("/{document_id}/comments", response_model=CommentRead, status_code=201)
def create_comment(
    document_id: UUID,
    payload: CommentCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Comment:
    membership = _membership(db, document_id, current_user.id)
    if not membership or membership.permission not in {PermissionLevel.owner, PermissionLevel.editor, PermissionLevel.commenter}:
        raise HTTPException(status_code=403, detail="Comment access required")
    comment = Comment(document_id=document_id, author_id=current_user.id, body=payload.body, anchor=payload.anchor, parent_id=payload.parent_id)
    db.add(comment)
    db.add(ActivityLog(document_id=document_id, actor_id=current_user.id, action="comment.added", detail=payload.body[:120]))
    db.commit()
    db.refresh(comment)
    return comment
