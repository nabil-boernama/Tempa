"""Allow Google sign-in accounts."""

import sqlalchemy as sa
from alembic import op

revision = "0004"
down_revision = "0003"
branch_labels = None
depends_on = None


def upgrade() -> None:
    with op.batch_alter_table("users") as batch:
        batch.add_column(sa.Column("google_sub", sa.String(255), nullable=True))
        batch.create_unique_constraint("uq_users_google_sub", ["google_sub"])
        batch.alter_column("password_hash", existing_type=sa.String(255), nullable=True)


def downgrade() -> None:
    google_only = op.get_bind().scalar(
        sa.text("SELECT COUNT(*) FROM users WHERE password_hash IS NULL")
    )
    if google_only:
        raise RuntimeError(f"{google_only} akun hanya memakai Google; downgrade dibatalkan.")
    with op.batch_alter_table("users") as batch:
        batch.alter_column("password_hash", existing_type=sa.String(255), nullable=False)
        batch.drop_constraint("uq_users_google_sub", type_="unique")
        batch.drop_column("google_sub")
