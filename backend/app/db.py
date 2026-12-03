from collections.abc import Iterator
from functools import lru_cache
from typing import Annotated

from fastapi import Depends
from sqlalchemy import Engine, create_engine
from sqlalchemy.orm import Session

from app.core.config import get_settings


@lru_cache
def get_engine(database_url: str) -> Engine:
    return create_engine(database_url, pool_pre_ping=True)


def get_db() -> Iterator[Session]:
    with Session(get_engine(get_settings().database_url)) as session:
        yield session


Db = Annotated[Session, Depends(get_db)]
