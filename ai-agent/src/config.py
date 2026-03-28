from pydantic_settings import BaseSettings
from pydantic import BaseModel


class LLMConfig(BaseModel):
    model_name: str = "gemini-2.5-flash"
    temperature: float = 0.85
    top_k: int = 50
    top_p: float = 0.9

    api_key: str = ""


class AppConfig(BaseModel):
    title: str = "LLM Service"
    version: str = "1.0.0"

    docs_url: str = "/docs"
    debug: bool = False

    host: str = "0.0.0.0"
    port: int = 8000

    cors_origins: list[str] = ["*"]
    cors_headers: list[str] = ["*"]
    cors_methods: list[str] = ["*"]
    cors_credentials: bool = True


class Config(BaseSettings):
    env: str = "dev"

    llm: LLMConfig = LLMConfig()
    app: AppConfig = AppConfig()

    class Config:
        env_file = ".env"
        env_nested_delimiter = "__"
        extra = "ignore"


config = Config()
