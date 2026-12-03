from functools import lru_cache

from pydantic import AnyHttpUrl, Field, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_ignore_empty=True, extra="ignore")

    app_name: str = "Tempa API"
    # Daftar origin dipisah koma, mis. "http://localhost:3000,https://tempa.example".
    cors_origins: str = "http://localhost:3000"
    database_url: str = "sqlite:///./tempa.db"
    jwt_secret: SecretStr = SecretStr("")
    azure_openai_endpoint: AnyHttpUrl | None = None
    azure_openai_api_key: SecretStr = SecretStr("")
    azure_openai_chat_deployment: str = ""
    azure_openai_embedding_deployment: str = ""
    azure_speech_endpoint: AnyHttpUrl | None = None
    azure_speech_region: str = ""
    azure_speech_key: SecretStr = SecretStr("")

    # Penyimpanan file CV (Azure Blob Storage; lokal memakai emulator Azurite).
    azure_storage_connection_string: SecretStr = SecretStr("")
    azure_storage_cv_container: str = "cvs"
    # Client ID OAuth Google (Google Identity Services) untuk login Google.
    google_client_id: str = ""
    smtp_host: str = ""
    smtp_port: int = Field(default=587, ge=1, le=65535)
    smtp_username: str = ""
    smtp_password: SecretStr = SecretStr("")
    smtp_sender: str = ""
    account_link_base_url: AnyHttpUrl = AnyHttpUrl("http://localhost:3000")

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
