from pathlib import Path
from typing import List, Union
from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

_BASE_DIR = Path(__file__).resolve().parent.parent
_ENV_FILES = [
    str(_BASE_DIR / ".env"),
    str(_BASE_DIR.parent / ".env"),
    ".env",
]


class Settings(BaseSettings):
    # App Information
    APP_NAME: str = "Single-Restaurant Food Ordering System"
    APP_VERSION: str = "1.0.0"
    API_V1_PREFIX: str = "/api/v1"
    DEBUG: bool = False

    # Database Configuration
    DATABASE_URL: str = "postgresql+psycopg2://postgres:postgres@localhost:5432/food_ordering_db"

    # Security & JWT
    SECRET_KEY: str = "priyanshi"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30

    # OTP Settings
    OTP_EXPIRE_MINUTES: int = 10
    OTP_RESEND_COOLDOWN_SECONDS: int = 0
    OTP_MAX_ATTEMPTS: int = 5

    # SMTP Configuration
    OTP_OVERRIDE_EMAIL: str = "dongapiyu011@gmail.com"
    SMTP_SERVER: str = "smtp.gmail.com"
    SMTP_HOST: str = "smtp.gmail.com"
    SMTP_PORT: int = 587
    SMTP_USERNAME: str = "dongapiyu011@gmail.com"
    SMTP_PASSWORD: str = "oxqe wieb ysdv apch"
    SMTP_FROM_EMAIL: str = "dongapiyu011@gmail.com"
    SMTP_USE_TLS: bool = True

    # CORS Settings
    CORS_ORIGINS: Union[List[str], str] = ["http://localhost:3000", "http://localhost:5173"]

    # Delivery Scope (Surat, Gujarat)
    DELIVERY_CITY: str = "Surat"
    DELIVERY_STATE: str = "Gujarat"
    DELIVERY_PINCODES: Union[List[str], str] = [
        "395001", "395002", "395003", "395004", "395005",
        "395006", "395007", "395008", "395009", "395010"
    ]

    # Payment Gateway Configuration (Optional/Placeholder)
    PAYMENT_GATEWAY_PROVIDER: str = ""
    PAYMENT_GATEWAY_KEY: str = ""
    PAYMENT_GATEWAY_SECRET: str = ""
    PAYMENT_WEBHOOK_SECRET: str = ""

    model_config = SettingsConfigDict(
        env_file=_ENV_FILES,
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore"
    )

    @field_validator("CORS_ORIGINS", mode="before")
    @classmethod
    def assemble_cors_origins(cls, v: Union[str, List[str]]) -> List[str]:
        if isinstance(v, str):
            return [i.strip() for i in v.split(",") if i.strip()]
        return v

    @field_validator("DELIVERY_PINCODES", mode="before")
    @classmethod
    def assemble_pincodes(cls, v: Union[str, List[str]]) -> List[str]:
        if isinstance(v, str):
            return [i.strip() for i in v.split(",") if i.strip()]
        return v


settings = Settings()
