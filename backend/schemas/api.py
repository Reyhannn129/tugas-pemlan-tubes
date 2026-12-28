from __future__ import annotations

from datetime import datetime
from typing import Any
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class UserRegister(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: str = Field(min_length=5, max_length=255)
    password: str = Field(min_length=8, max_length=128)
    role: str = Field(default="student", pattern="^(student|ukm_admin)$")


class UserLogin(BaseModel):
    email: str = Field(min_length=5, max_length=255)
    password: str = Field(min_length=1, max_length=128)


class UserUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=120)
    role: str | None = Field(default=None, pattern="^(student|ukm_admin|admin)$")


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    email: str
    role: str
    deleted_at: datetime | None = None


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class EventCreate(BaseModel):
    ukm_id: UUID
    title: str = Field(min_length=3, max_length=200)
    description: str | None = Field(default=None, max_length=5000)
    starts_at: datetime
    location: str | None = Field(default=None, max_length=255)
    deadline: datetime
    status: str = Field(default="published", pattern="^(draft|published|closed)$")
    quota: int = Field(ge=0, le=1_000_000)


class EventResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    ukm_id: UUID
    title: str
    description: str | None
    starts_at: datetime
    location: str | None
    deadline: datetime
    quota: int
    registered_count: int
    status: str


class EventRegistrationCreate(BaseModel):
    phone: str = Field(min_length=8, max_length=32, pattern=r"^[+0-9][0-9 ()-]{7,31}$")
    faculty: str = Field(min_length=3, max_length=160)
    motivation: str = Field(min_length=20, max_length=1000)


class RegistrationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    event_id: UUID
    registration_token: UUID
    status: str
    phone: str
    faculty: str
    motivation: str
    created_at: datetime
    cancelled_at: datetime | None


class RecruitmentCreate(BaseModel):
    ukm_id: UUID
    title: str = Field(min_length=3, max_length=200)
    description: str | None = Field(default=None, max_length=5000)
    deadline: datetime


class RecruitmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    ukm_id: UUID
    title: str
    description: str | None
    deadline: datetime
    announced_at: datetime | None
    status: str


class ApplicationCreate(BaseModel):
    division_id: UUID
    motivation: str = Field(min_length=20, max_length=5000)


class ApplicationStatusUpdate(BaseModel):
    status: str = Field(pattern="^(berkas|wawancara|diterima|ditolak)$")


class ApplicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    user_id: UUID
    recruitment_id: UUID
    division_id: UUID
    status: str
    motivation: str
    submitted_at: datetime
    updated_at: datetime
    visible_status: str | None = None

class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    application_id: UUID
    original_filename: str
    content_type: str
    size_bytes: int
    created_at: datetime


class EvaluationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    application_id: UUID
    grade: str
    similarity_score: float
    notes: str | None
    is_fallback: bool
    created_at: datetime


class UKMCreate(BaseModel):
    name: str = Field(min_length=2, max_length=160)
    description: str | None = Field(default=None, max_length=5000)


class UKMResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    description: str | None
    deleted_at: datetime | None


class DivisionCreate(BaseModel):
    name: str = Field(min_length=2, max_length=120)


class DivisionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    ukm_id: UUID
    name: str
    deleted_at: datetime | None

class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    type: str
    title: str
    message: str
    resource_type: str | None
    resource_id: UUID | None
    read_at: datetime | None
    created_at: datetime


class ProfileUpdate(BaseModel):
    name: str = Field(min_length=2, max_length=120)


class PasswordChange(BaseModel):
    current_password: str = Field(min_length=1, max_length=128)
    new_password: str = Field(min_length=8, max_length=128)


class ReportSummaryResponse(BaseModel):
    events: dict[str, int]
    recruitments: dict[str, int]
    registrations: dict[str, int]
    applications: dict[str, int]
    quotas: dict[str, int]


class AuditDashboardResponse(BaseModel):
    total_requests: int
    frequency_by_status: dict[str, int]
    endpoints_by_status: dict[str, list[str]]
    unique_ip_count: int


class ErrorResponse(BaseModel):
    error: str
    message: str
    details: dict[str, Any] | None = None
