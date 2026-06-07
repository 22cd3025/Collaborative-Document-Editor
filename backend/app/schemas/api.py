from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.models import PermissionLevel


class UserCreate(BaseModel):
    name: str = Field(min_length=2, max_length=160)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserRead(BaseModel):
    id: UUID
    name: str
    email: EmailStr
    profile_photo: str | None = None
    bio: str | None = None
    is_verified: bool
    last_active_at: datetime | None = None

    model_config = ConfigDict(from_attributes=True)


class TokenPair(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    user: UserRead


class DocumentCreate(BaseModel):
    title: str = "Untitled document"
    workspace_id: UUID | None = None
    tags: list[str] = Field(default_factory=list)


class DocumentUpdate(BaseModel):
    title: str | None = None
    content: dict | None = None
    is_public: bool | None = None


class DocumentRead(BaseModel):
    id: UUID
    title: str
    content: dict
    is_public: bool
    share_token: str
    workspace_id: UUID | None = None
    tags: list[str] = Field(default_factory=list)
    permission: PermissionLevel = PermissionLevel.owner
    updated_at: datetime
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ShareInvite(BaseModel):
    email: EmailStr
    permission: PermissionLevel


class CommentCreate(BaseModel):
    body: str = Field(min_length=1)
    anchor: dict = Field(default_factory=dict)
    parent_id: UUID | None = None


class CommentRead(BaseModel):
    id: UUID
    author_id: UUID
    parent_id: UUID | None
    body: str
    anchor: dict
    resolved: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class VersionRead(BaseModel):
    id: UUID
    label: str
    change_summary: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ActivityRead(BaseModel):
    id: UUID
    action: str
    detail: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class WorkspaceCreate(BaseModel):
    name: str = Field(min_length=2, max_length=160)


class WorkspaceRead(BaseModel):
    id: UUID
    name: str
    slug: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class NotificationRead(BaseModel):
    id: UUID
    title: str
    body: str
    read_at: datetime | None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class AiRequest(BaseModel):
    action: str
    text: str


class AiResponse(BaseModel):
    action: str
    result: str
