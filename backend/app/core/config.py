from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy.engine import URL


class Settings(BaseSettings):
    """Reads configuration from environment variables and the .env file."""

    app_env: str = "development"
    db_host: str = "localhost"
    db_port: int = 5432
    db_name: str = "walton_lift"
    db_user: str = "walton_app"
    db_password: str
    cors_origins: str = "http://localhost:5173"

    # Login security
    secret_key: str
    access_token_minutes: int = 60

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    @property
    def database_url(self) -> URL:
        # URL.create handles special characters in the password safely.
        return URL.create(
            drivername="postgresql+psycopg",
            username=self.db_user,
            password=self.db_password,
            host=self.db_host,
            port=self.db_port,
            database=self.db_name,
        )

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def cookie_secure(self) -> bool:
        # Cookies are sent only over HTTPS outside development.
        return self.app_env != "development"


settings = Settings()