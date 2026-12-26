"""Create the initial portal schema.

Revision ID: 0001_initial_schema
Revises:
Create Date: 2026-12-26
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "0001_initial_schema"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "users",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("name", sa.String(length=120), nullable=False),
        sa.Column("email", sa.String(length=255), nullable=False),
        sa.Column("password_hash", sa.String(length=255), nullable=False),
        sa.Column("role", sa.String(length=32), nullable=False),
        sa.Column("deleted_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("CURRENT_TIMESTAMP"), nullable=False),
        sa.PrimaryKeyConstraint("id", name="pk_users"),
        sa.UniqueConstraint("email", name="uq_users_email"),
    )
    op.create_table(
        "ukm",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("name", sa.String(length=160), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("deleted_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("CURRENT_TIMESTAMP"), nullable=False),
        sa.PrimaryKeyConstraint("id", name="pk_ukm"),
        sa.UniqueConstraint("name", name="uq_ukm_name"),
    )
    op.create_table(
        "ukm_members",
        sa.Column("user_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("ukm_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("deleted_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("CURRENT_TIMESTAMP"), nullable=False),
        sa.ForeignKeyConstraint(["ukm_id"], ["ukm.id"], name="fk_ukm_members_ukm_id_ukm", ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], name="fk_ukm_members_user_id_users", ondelete="RESTRICT"),
        sa.PrimaryKeyConstraint("user_id", "ukm_id", name="pk_ukm_members"),
    )
    op.create_table(
        "divisions",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("ukm_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("name", sa.String(length=120), nullable=False),
        sa.Column("deleted_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("CURRENT_TIMESTAMP"), nullable=False),
        sa.ForeignKeyConstraint(["ukm_id"], ["ukm.id"], name="fk_divisions_ukm_id_ukm", ondelete="RESTRICT"),
        sa.PrimaryKeyConstraint("id", name="pk_divisions"),
    )
    op.create_table(
        "events",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("ukm_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("title", sa.String(length=200), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("starts_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("location", sa.String(length=255), nullable=True),
        sa.Column("deadline", sa.DateTime(timezone=True), nullable=False),
        sa.Column("quota", sa.Integer(), server_default="0", nullable=False),
        sa.Column("registered_count", sa.Integer(), server_default="0", nullable=False),
        sa.Column("deleted_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("status", sa.String(length=32), server_default="draft", nullable=False),
        sa.CheckConstraint("quota >= 0", name="ck_events_quota_nonnegative"),
        sa.CheckConstraint("registered_count >= 0", name="ck_events_registered_count_nonnegative"),
        sa.CheckConstraint("registered_count <= quota", name="ck_events_registered_count_lte_quota"),
        sa.ForeignKeyConstraint(["ukm_id"], ["ukm.id"], name="fk_events_ukm_id_ukm", ondelete="RESTRICT"),
        sa.PrimaryKeyConstraint("id", name="pk_events"),
    )
    op.create_table(
        "event_registrations",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("user_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("event_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("registration_token", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("status", sa.String(length=32), server_default="registered", nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("CURRENT_TIMESTAMP"), nullable=False),
        sa.Column("cancelled_at", sa.DateTime(timezone=True), nullable=True),
        sa.CheckConstraint("status IN ('registered', 'cancelled')", name="ck_event_registrations_status_valid"),
        sa.ForeignKeyConstraint(["event_id"], ["events.id"], name="fk_event_registrations_event_id_events", ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], name="fk_event_registrations_user_id_users", ondelete="RESTRICT"),
        sa.PrimaryKeyConstraint("id", name="pk_event_registrations"),
        sa.UniqueConstraint("registration_token", name="uq_event_registrations_registration_token"),
        sa.UniqueConstraint("user_id", "event_id", name="uq_event_registrations_user_event"),
    )
    op.create_table(
        "recruitments",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("ukm_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("title", sa.String(length=200), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("deadline", sa.DateTime(timezone=True), nullable=False),
        sa.Column("announced_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("deleted_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("status", sa.String(length=32), server_default="draft", nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("CURRENT_TIMESTAMP"), nullable=False),
        sa.ForeignKeyConstraint(["ukm_id"], ["ukm.id"], name="fk_recruitments_ukm_id_ukm", ondelete="RESTRICT"),
        sa.PrimaryKeyConstraint("id", name="pk_recruitments"),
    )
    op.create_table(
        "recruitment_divisions",
        sa.Column("recruitment_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("division_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("quota", sa.Integer(), server_default="0", nullable=False),
        sa.Column("accepted_count", sa.Integer(), server_default="0", nullable=False),
        sa.CheckConstraint("quota >= 0", name="ck_recruitment_divisions_quota_nonnegative"),
        sa.CheckConstraint("accepted_count >= 0", name="ck_recruitment_divisions_accepted_count_nonnegative"),
        sa.CheckConstraint("accepted_count <= quota", name="ck_recruitment_divisions_accepted_count_lte_quota"),
        sa.ForeignKeyConstraint(["division_id"], ["divisions.id"], name="fk_recruitment_divisions_division_id_divisions", ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(["recruitment_id"], ["recruitments.id"], name="fk_recruitment_divisions_recruitment_id_recruitments", ondelete="RESTRICT"),
        sa.PrimaryKeyConstraint("recruitment_id", "division_id", name="pk_recruitment_divisions"),
    )
    op.create_table(
        "applications",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("user_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("recruitment_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("division_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("status", sa.String(length=32), server_default="berkas", nullable=False),
        sa.Column("motivation", sa.Text(), nullable=False),
        sa.Column("submitted_at", sa.DateTime(timezone=True), server_default=sa.text("CURRENT_TIMESTAMP"), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("CURRENT_TIMESTAMP"), nullable=False),
        sa.CheckConstraint("status IN ('berkas', 'wawancara', 'diterima', 'ditolak')", name="ck_applications_status_valid"),
        sa.ForeignKeyConstraint(["recruitment_id", "division_id"], ["recruitment_divisions.recruitment_id", "recruitment_divisions.division_id"], name="fk_applications_recruitment_division", ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], name="fk_applications_user_id_users", ondelete="RESTRICT"),
        sa.PrimaryKeyConstraint("id", name="pk_applications"),
        sa.UniqueConstraint("user_id", "recruitment_id", name="uq_applications_user_recruitment"),
    )
    op.create_table(
        "evaluations",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("application_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("grade", sa.String(length=1), nullable=False),
        sa.Column("similarity_score", sa.Numeric(precision=4, scale=3), nullable=False),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column("is_fallback", sa.Boolean(), server_default=sa.false(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("CURRENT_TIMESTAMP"), nullable=False),
        sa.CheckConstraint("grade IN ('A', 'B', 'C', 'D')", name="ck_evaluations_grade_valid"),
        sa.CheckConstraint("similarity_score >= 0.0 AND similarity_score <= 1.0", name="ck_evaluations_similarity_score_valid"),
        sa.ForeignKeyConstraint(["application_id"], ["applications.id"], name="fk_evaluations_application_id_applications", ondelete="RESTRICT"),
        sa.PrimaryKeyConstraint("id", name="pk_evaluations"),
    )
    op.create_table(
        "audit_logs",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("user_id", sa.Uuid(as_uuid=True), nullable=True),
        sa.Column("ip_address", sa.String(length=45), nullable=False),
        sa.Column("endpoint", sa.String(length=255), nullable=False),
        sa.Column("status_code", sa.Integer(), nullable=False),
        sa.Column("method", sa.String(length=10), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("CURRENT_TIMESTAMP"), nullable=False),
        sa.Column("metadata", sa.JSON(), nullable=True),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], name="fk_audit_logs_user_id_users", ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("id", name="pk_audit_logs"),
    )


def downgrade() -> None:
    op.drop_table("audit_logs")
    op.drop_table("evaluations")
    op.drop_table("applications")
    op.drop_table("recruitment_divisions")
    op.drop_table("recruitments")
    op.drop_table("event_registrations")
    op.drop_table("events")
    op.drop_table("divisions")
    op.drop_table("ukm_members")
    op.drop_table("ukm")
    op.drop_table("users")
