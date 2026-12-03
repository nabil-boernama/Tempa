"""Create accounts, onboarding profiles and CVs."""

import sqlalchemy as sa
from alembic import op

revision = "0001"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "users",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("email", sa.String(254), nullable=False, unique=True),
        sa.Column("password_hash", sa.String(255), nullable=False),
    )
    op.create_table(
        "profiles",
        sa.Column(
            "user_id", sa.Uuid(), sa.ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
        ),
        sa.Column("name", sa.String(120), nullable=False),
        sa.Column("campus", sa.String(180), nullable=False),
        sa.Column("major", sa.String(180), nullable=False),
        sa.Column("semester", sa.Integer(), nullable=False),
        sa.Column("career_interest", sa.String(300), nullable=False),
        sa.Column("six_month_goal", sa.String(1000), nullable=False),
    )
    op.create_table(
        "cvs",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column(
            "user_id", sa.Uuid(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False
        ),
        sa.Column("filename", sa.String(255), nullable=False),
        sa.Column("pdf", sa.LargeBinary(), nullable=False),
        sa.Column("extracted", sa.JSON(), nullable=False),
        sa.Column("confirmed", sa.Boolean(), nullable=False),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
    )
    op.create_index("ix_cvs_user_id", "cvs", ["user_id"])


def downgrade() -> None:
    op.drop_table("cvs")
    op.drop_table("profiles")
    op.drop_table("users")
