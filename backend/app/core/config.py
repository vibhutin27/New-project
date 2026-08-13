from pydantic import BaseModel


class Settings(BaseModel):
    app_name: str = "Figma Crew Builder API"
    cors_origins: list[str] = ["http://localhost:3000"]


settings = Settings()

