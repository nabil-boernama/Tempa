"""Add contact details and career preferences to profiles (Figma Profil Saya)."""

import sqlalchemy as sa
from alembic import op

revision = "0009"
down_revision = "0008"
branch_labels = None
depends_on = None

text_columns = {
    "phone": 30,
    "location": 120,
    "job_type": 40,
    "industry": 120,
    "preferred_location": 120,
}


def upgrade() -> None:
    with op.batch_alter_table("profiles") as batch:
        for name, length in text_columns.items():
            batch.add_column(sa.Column(name, sa.String(length), nullable=False, server_default=""))
        batch.add_column(sa.Column("birth_date", sa.Date(), nullable=True))
        batch.add_column(sa.Column("work_modes", sa.JSON(), nullable=False, server_default="[]"))


def downgrade() -> None:
    with op.batch_alter_table("profiles") as batch:
        batch.drop_column("work_modes")
        batch.drop_column("birth_date")
        for name in reversed(text_columns):
            batch.drop_column(name)
