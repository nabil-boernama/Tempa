"""Add curated internships and the initial December 2026 snapshot."""

import json
from datetime import date
from pathlib import Path

import sqlalchemy as sa
from alembic import op

revision = "0002"
down_revision = "0001"
branch_labels = None
depends_on = None


def upgrade() -> None:
    table = op.create_table(
        "curated_jobs",
        sa.Column("id", sa.String(40), primary_key=True),
        sa.Column("title", sa.String(200), nullable=False),
        sa.Column("organization", sa.String(180), nullable=False),
        sa.Column("unit", sa.String(240), nullable=False),
        sa.Column("location", sa.String(120), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("skill_tags", sa.JSON(), nullable=False),
        sa.Column("skill_basis", sa.String(16), nullable=False),
        sa.Column("application_opens", sa.Date(), nullable=False),
        sa.Column("application_deadline", sa.Date(), nullable=False),
        sa.Column("source_url", sa.Text(), nullable=False),
        sa.Column("verified_on", sa.Date(), nullable=False),
    )
    seed = Path(__file__).with_name("internships_2026_12_03.json")
    rows = json.loads(seed.read_text(encoding="utf-8"))
    for row in rows:
        for field in ("application_opens", "application_deadline", "verified_on"):
            row[field] = date.fromisoformat(row[field])
        if op.get_context().as_sql:
            row["skill_tags"] = op.inline_literal(json.dumps(row["skill_tags"], ensure_ascii=False))
    op.bulk_insert(table, rows, multiinsert=not op.get_context().as_sql)


def downgrade() -> None:
    op.drop_table("curated_jobs")
