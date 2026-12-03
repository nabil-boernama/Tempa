"""Penyimpanan file PDF CV di Azure Blob Storage."""

from functools import lru_cache
from typing import Annotated, Protocol

from azure.core.exceptions import AzureError, ResourceExistsError, ResourceNotFoundError
from azure.storage.blob import BlobServiceClient, ContainerClient, ContentSettings
from fastapi import Depends, HTTPException

from app.core.config import get_settings


class CVStorage(Protocol):
    def upload(self, name: str, data: bytes) -> None: ...

    def download(self, name: str) -> bytes: ...

    def delete(self, name: str) -> None: ...


class StoredFileMissing(Exception):
    pass


class AzureBlobCVStorage:
    def __init__(self, container: ContainerClient) -> None:
        self.container = container
        self.container_ready = False

    def ensure_container(self) -> None:
        if self.container_ready:
            return
        try:
            self.container.create_container()
        except ResourceExistsError:
            pass
        self.container_ready = True

    def upload(self, name: str, data: bytes) -> None:
        self.ensure_container()
        self.container.upload_blob(
            name,
            data,
            overwrite=False,
            content_settings=ContentSettings(content_type="application/pdf"),
        )

    def download(self, name: str) -> bytes:
        try:
            return self.container.download_blob(name).readall()
        except ResourceNotFoundError as exc:
            raise StoredFileMissing(name) from exc

    def delete(self, name: str) -> None:
        try:
            self.container.delete_blob(name)
        except ResourceNotFoundError:
            pass


@lru_cache
def blob_storage(connection_string: str, container: str) -> AzureBlobCVStorage:
    service = BlobServiceClient.from_connection_string(connection_string)
    return AzureBlobCVStorage(service.get_container_client(container))


def get_cv_storage() -> CVStorage:
    settings = get_settings()
    connection_string = settings.azure_storage_connection_string.get_secret_value()
    if not connection_string:
        raise HTTPException(503, "Penyimpanan CV belum dikonfigurasi.")
    return blob_storage(connection_string, settings.azure_storage_cv_container)


CVStorageDep = Annotated[CVStorage, Depends(get_cv_storage)]
StorageError = AzureError
