"""Menetapkan role sebuah akun dari terminal server.

Dipakai untuk menunjuk super admin pertama; setelah itu super admin dapat mengatur
role lewat panel admin. Setiap perubahan tercatat di audit log dengan pelaku "cli".

    uv run python -m app.admin_cli set-role nama@contoh.com super_admin
    uv run python -m app.admin_cli set-role nama@contoh.com user
"""

import argparse
import sys

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.audit import record
from app.core.config import get_settings
from app.db import get_engine
from app.models import User

ROLES = ("user", "admin", "super_admin")


def set_role(email: str, role: str) -> bool:
    with Session(get_engine(get_settings().database_url)) as db:
        user = db.scalar(select(User).where(User.email == email.strip().lower()))
        if user is None:
            return False
        if user.role != role:
            details = {"email": user.email, "from": user.role, "to": role}
            user.role = role
            record(db, None, "user.role_change", "user", str(user.id), details)
            db.commit()
        return True


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Kelola role akun Tempa.")
    sub = parser.add_subparsers(dest="command", required=True)
    set_cmd = sub.add_parser("set-role", help="Tetapkan role sebuah akun.")
    set_cmd.add_argument("email")
    set_cmd.add_argument("role", choices=ROLES)
    args = parser.parse_args(argv)
    if not set_role(args.email, args.role):
        print(f"Akun {args.email} tidak ditemukan. Akun harus mendaftar dulu.", file=sys.stderr)
        return 1
    print(f"Role {args.email} sekarang {args.role}.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
