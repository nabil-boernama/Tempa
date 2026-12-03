"""Store the latest matching result for each personal job."""

import sqlalchemy as sa
from alembic import op

revision = "0008"
down_revision = "0007"
branch_labels = None
depends_on = None


def upgrade() -> None:
    with op.batch_alter_table("personal_jobs") as batch:
        batch.add_column(sa.Column("last_match", sa.JSON(), nullable=True))


def downgrade() -> None:
    with op.batch_alter_table("personal_jobs") as batch:
        batch.drop_column("last_match")
