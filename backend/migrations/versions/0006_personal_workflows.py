"""Persist personal jobs, interview sessions and account actions."""

import sqlalchemy as sa
from alembic import op

revision = "0006"
down_revision = "0005"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "users",
        sa.Column("email_verified", sa.Boolean(), nullable=False, server_default=sa.false()),
    )
    op.add_column(
        "users", sa.Column("token_version", sa.Integer(), nullable=False, server_default="0")
    )
    op.execute(sa.text("UPDATE users SET email_verified = TRUE WHERE google_sub IS NOT NULL"))
    op.create_table(
        "personal_jobs",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column(
            "user_id", sa.Uuid(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False
        ),
        sa.Column(
            "catalog_id", sa.String(40), sa.ForeignKey("curated_jobs.id", ondelete="SET NULL")
        ),
        sa.Column("title", sa.String(200), nullable=False),
        sa.Column("organization", sa.String(180), nullable=False),
        sa.Column("location", sa.String(120), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("required_skills", sa.JSON(), nullable=False),
        sa.Column("source_url", sa.Text()),
        sa.Column("status", sa.String(16), nullable=False),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.UniqueConstraint("user_id", "catalog_id", name="uq_personal_jobs_catalog"),
    )
    op.create_index("ix_personal_jobs_user_id", "personal_jobs", ["user_id"])
    op.create_table(
        "job_reports",
        sa.Column(
            "job_id",
            sa.Uuid(),
            sa.ForeignKey("personal_jobs.id", ondelete="CASCADE"),
            primary_key=True,
        ),
        sa.Column("reason", sa.String(1000), nullable=False),
        sa.Column("resolved", sa.Boolean(), nullable=False),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
    )
    op.create_table(
        "interview_sessions",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column(
            "user_id", sa.Uuid(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False
        ),
        sa.Column("job_title", sa.String(200), nullable=False),
        sa.Column("job_key", sa.String(600), nullable=False),
        sa.Column("questions", sa.JSON(), nullable=False),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
    )
    op.create_index("ix_interview_sessions_user_id", "interview_sessions", ["user_id"])
    op.create_table(
        "interview_answers",
        sa.Column(
            "session_id",
            sa.Uuid(),
            sa.ForeignKey("interview_sessions.id", ondelete="CASCADE"),
            primary_key=True,
        ),
        sa.Column("question_number", sa.Integer(), primary_key=True),
        sa.Column("transcript", sa.Text(), nullable=False),
        sa.Column("speech_observations", sa.Text()),
        sa.Column("evaluation", sa.JSON(), nullable=False),
    )
    op.create_table(
        "account_actions",
        sa.Column(
            "user_id", sa.Uuid(), sa.ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
        ),
        sa.Column("purpose", sa.String(16), primary_key=True),
        sa.Column("token_hash", sa.String(64), nullable=False, unique=True),
        sa.Column("issued_at", sa.Integer(), nullable=False),
        sa.Column("expires_at", sa.Integer(), nullable=False),
        sa.Column("token_version", sa.Integer(), nullable=False),
    )


def downgrade() -> None:
    op.drop_table("account_actions")
    op.drop_table("interview_answers")
    op.drop_table("interview_sessions")
    op.drop_table("job_reports")
    op.drop_table("personal_jobs")
    op.drop_column("users", "token_version")
    op.drop_column("users", "email_verified")
