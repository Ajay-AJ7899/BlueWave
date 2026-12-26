from functools import lru_cache
import os
from pathlib import Path

from pydantic import BaseModel, Field


class Settings(BaseModel):
    app_name: str = "Ocean Intelligence Simulation Engine"
    app_version: str = "1.0.0"
    debug: bool = False
    log_level: str = "INFO"
    api_prefix: str = ""
    cors_origins: list[str] = Field(default_factory=lambda: ["*"])
    vessel_provider: str = "vesselfinder"
    vessel_provider_timeout_seconds: float = 8.0
    vesselfinder_api_key: str | None = None
    vesselfinder_mmsi_list: list[str] = Field(default_factory=list)
    datadocked_api_key: str | None = None
    openweather_api_key: str | None = None


def _load_dotenv() -> None:
    env_path = Path.cwd() / ".env"
    if not env_path.exists():
        return

    for raw_line in env_path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue

        key, value = line.split("=", 1)
        key = key.strip()
        value = value.strip().strip('"').strip("'")

        if key and key not in os.environ:
            os.environ[key] = value


@lru_cache
def get_settings() -> Settings:
    _load_dotenv()
    raw_origins = os.getenv("CORS_ORIGINS", "*")
    origins = [origin.strip() for origin in raw_origins.split(",") if origin.strip()]
    raw_vesselfinder_mmsi_list = os.getenv("VESSELFINDER_MMSI_LIST", "")
    vesselfinder_mmsi_list = [
        mmsi.strip()
        for mmsi in raw_vesselfinder_mmsi_list.split(",")
        if mmsi.strip()
    ]

    return Settings(
        debug=os.getenv("DEBUG", "false").lower() == "true",
        log_level=os.getenv("LOG_LEVEL", "INFO").upper(),
        cors_origins=origins or ["*"],
        vessel_provider=os.getenv("VESSEL_PROVIDER", "vesselfinder").lower(),
        vessel_provider_timeout_seconds=float(
            os.getenv("VESSEL_PROVIDER_TIMEOUT_SECONDS", "8.0")
        ),
        vesselfinder_api_key=os.getenv("VESSELFINDER_API_KEY"),
        vesselfinder_mmsi_list=vesselfinder_mmsi_list,
        datadocked_api_key=os.getenv("DATADOCKED_API_KEY"),
        openweather_api_key=os.getenv("OPENWEATHER_API_KEY"),
    )
