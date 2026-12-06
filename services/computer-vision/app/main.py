import uuid
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .api import capabilities, geometry, health, images, jobs, rendering, textures
from .core.config import get_settings
from .core.errors import CVServiceError, ErrorCode
from .core.logging import configure_logging


def create_app() -> FastAPI:
    settings = get_settings()
    logger = configure_logging(settings.log_level)

    app = FastAPI(
        title="INTIOSS Computer Vision Service",
        version=settings.service_version,
        docs_url="/docs" if settings.environment == "development" else None,
        redoc_url=None,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.allowed_origins,
        allow_credentials=False,
        allow_methods=["GET", "POST"],
        allow_headers=["Content-Type", "X-API-Key", "X-Request-ID"],
    )

    @app.middleware("http")
    async def request_id_middleware(request: Request, call_next):
        request_id = request.headers.get("X-Request-ID") or str(uuid.uuid4())
        request.state.request_id = request_id
        response = await call_next(request)
        response.headers["X-Request-ID"] = request_id
        return response

    @app.exception_handler(CVServiceError)
    async def cv_error_handler(request: Request, exc: CVServiceError):
        request_id = getattr(request.state, "request_id", "unknown")
        logger.warning(
            f"CVServiceError {exc.code.value}: {exc.message}",
            extra={"request_id": request_id},
        )
        return JSONResponse(
            status_code=exc.status_code,
            content={
                "requestId": request_id,
                "status": "error",
                "error": {
                    "code": exc.code.value,
                    "message": exc.message,
                },
            },
        )

    @app.exception_handler(Exception)
    async def unhandled_error_handler(request: Request, exc: Exception):
        request_id = getattr(request.state, "request_id", "unknown")
        logger.error(
            f"Unhandled exception: {type(exc).__name__}",
            extra={"request_id": request_id},
        )
        return JSONResponse(
            status_code=500,
            content={
                "requestId": request_id,
                "status": "error",
                "error": {
                    "code": ErrorCode.INTERNAL_PROCESSING_ERROR.value,
                    "message": "Internal image processing error.",
                },
            },
        )

    app.include_router(health.router)
    app.include_router(capabilities.router)
    app.include_router(images.router)
    app.include_router(geometry.router)
    app.include_router(textures.router)
    app.include_router(rendering.router)
    app.include_router(jobs.router)
    return app


app = create_app()
