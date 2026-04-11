"""Application configuration"""
from pydantic_settings import BaseSettings
from pathlib import Path


class Settings(BaseSettings):
    """Application settings from environment variables"""

    # Database
    database_url: str = "sqlite:///./rental_kun.db"

    # App
    app_title: str = "Rental Kun - Equipment Rental System"
    app_version: str = "0.1.0"
    debug: bool = False

    # Authentication
    api_key: str = ""

    class Config:
        env_file = ".env"
        case_sensitive = False


settings = Settings()
