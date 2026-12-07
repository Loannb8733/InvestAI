"""add declared net worth

Revision ID: d9a4b2c6e8f1
Revises: c8f3a1d5e7b2
Create Date: 2026-12-07 12:00:00.000000

Patrimoine global déclaré par l'utilisateur : l'application ne connaît que ce qui y est suivi, alors que le montant
suggéré par l'Audit Lab se rapporte au patrimoine entier (règlement ECSP, art. 21).
"""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "d9a4b2c6e8f1"
down_revision: str | None = "c8f3a1d5e7b2"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column("users", sa.Column("declared_net_worth_eur", sa.Numeric(14, 2), nullable=True))


def downgrade() -> None:
    op.drop_column("users", "declared_net_worth_eur")
