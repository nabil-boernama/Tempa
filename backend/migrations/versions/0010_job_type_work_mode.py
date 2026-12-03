"""Job type and work mode for jobs; link interview sessions to the job they practise for."""

import sqlalchemy as sa
from alembic import op

revision = "0010"
down_revision = "0009"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Semua lowongan kurasi awal adalah magang; mode kerjanya belum diketahui (string kosong).
    with op.batch_alter_table("curated_jobs") as batch:
        batch.add_column(
            sa.Column("employment_type", sa.String(20), nullable=False, server_default="Internship")
        )
        batch.add_column(sa.Column("work_mode", sa.String(10), nullable=False, server_default=""))
    with op.batch_alter_table("personal_jobs") as batch:
        batch.add_column(
            sa.Column("employment_type", sa.String(20), nullable=False, server_default="")
        )
        batch.add_column(sa.Column("work_mode", sa.String(10), nullable=False, server_default=""))
    op.execute(
        "UPDATE personal_jobs SET employment_type = 'Internship' WHERE catalog_id IS NOT NULL"
    )
    with op.batch_alter_table("interview_sessions") as batch:
        batch.add_column(
            sa.Column("organization", sa.String(180), nullable=False, server_default="")
        )
        batch.add_column(sa.Column("location", sa.String(120), nullable=False, server_default=""))
        batch.add_column(
            sa.Column("employment_type", sa.String(20), nullable=False, server_default="")
        )
        batch.add_column(sa.Column("work_mode", sa.String(10), nullable=False, server_default=""))
        batch.add_column(sa.Column("catalog_id", sa.String(40), nullable=True))
        batch.add_column(sa.Column("personal_job_id", sa.Uuid(), nullable=True))
        batch.create_foreign_key(
            "fk_interview_sessions_catalog",
            "curated_jobs",
            ["catalog_id"],
            ["id"],
            ondelete="SET NULL",
        )
        batch.create_foreign_key(
            "fk_interview_sessions_personal_job",
            "personal_jobs",
            ["personal_job_id"],
            ["id"],
            ondelete="SET NULL",
        )


def downgrade() -> None:
    with op.batch_alter_table("interview_sessions") as batch:
        batch.drop_constraint("fk_interview_sessions_personal_job", type_="foreignkey")
        batch.drop_constraint("fk_interview_sessions_catalog", type_="foreignkey")
        for name in (
            "personal_job_id",
            "catalog_id",
            "work_mode",
            "employment_type",
            "location",
            "organization",
        ):
            batch.drop_column(name)
    for table in ("personal_jobs", "curated_jobs"):
        with op.batch_alter_table(table) as batch:
            batch.drop_column("work_mode")
            batch.drop_column("employment_type")
