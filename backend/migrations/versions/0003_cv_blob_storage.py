"""Store CV PDFs in Azure Blob Storage."""

import sqlalchemy as sa
from alembic import op

revision = "0003"
down_revision = "0002"
branch_labels = None
depends_on = None


def upgrade() -> None:
    with op.batch_alter_table("cvs") as batch:
        batch.add_column(sa.Column("blob_name", sa.String(300), nullable=True))
        batch.alter_column("pdf", existing_type=sa.LargeBinary(), nullable=True)


def downgrade() -> None:
    # Jangan menghapus data: CV yang hanya ada di Blob harus dipindahkan dulu secara manual.
    blob_only = op.get_bind().scalar(sa.text("SELECT COUNT(*) FROM cvs WHERE pdf IS NULL"))
    if blob_only:
        raise RuntimeError(f"{blob_only} CV hanya tersimpan di Blob; downgrade dibatalkan.")
    with op.batch_alter_table("cvs") as batch:
        batch.alter_column("pdf", existing_type=sa.LargeBinary(), nullable=False)
        batch.drop_column("blob_name")
