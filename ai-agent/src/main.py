from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from src.routers import router
from src.config import config


def get_app():
    app = FastAPI(**config.app.model_dump())

    app.add_middleware(
        CORSMiddleware,
        allow_origins=config.app.cors_origins,
        allow_headers=config.app.cors_headers,
        allow_methods=config.app.cors_methods,
    )

    app.include_router(router)

    return app


app = get_app()
