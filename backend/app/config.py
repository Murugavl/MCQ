from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=BACKEND_DIR / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    MONGODB_URI: str = ""
    MONGODB_DB_NAME: str = "prepdesk_mcq"

    ADMIN_USERNAME: str = "admin"
    ADMIN_PASSWORD: str = ""

    JWT_SECRET_KEY: str = ""
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRE_HOURS: int = 24

    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173"

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip().rstrip("/") for o in self.CORS_ORIGINS.split(",") if o.strip()]

    @property
    def has_real_mongo_uri(self) -> bool:
        uri = self.MONGODB_URI.strip()
        if not uri:
            return False
        if "<username>" in uri or "<password>" in uri or "<cluster-url>" in uri:
            return False
        return uri.startswith("mongodb://") or uri.startswith("mongodb+srv://")


settings = Settings()
