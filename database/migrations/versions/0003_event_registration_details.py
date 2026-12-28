"""Add details collected during event registration.

Revision ID: 0003_event_registration_details
Revises: 0002_documents_notifications
Create Date: 2026-12-28
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "0003_event_registration_details"
down_revision: Union[str, None] = "0002_documents_notifications"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("event_registrations", sa.Column("phone", sa.String(length=32), nullable=False, server_default=""))
    op.add_column("event_registrations", sa.Column("faculty", sa.String(length=160), nullable=False, server_default=""))
    op.add_column("event_registrations", sa.Column("motivation", sa.Text(), nullable=False, server_default=""))
    op.alter_column("event_registrations", "phone", server_default=None)
    op.alter_column("event_registrations", "faculty", server_default=None)
    op.alter_column("event_registrations", "motivation", server_default=None)


def downgrade() -> None:
    op.drop_column("event_registrations", "motivation")
    op.drop_column("event_registrations", "faculty")
    op.drop_column("event_registrations", "phone")
