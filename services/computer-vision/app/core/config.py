import os
from dataclasses import dataclass, field


@dataclass(frozen=True)
class Settings:
    service_name: str = os.getenv("CV_SERVICE_NAME", "intioss-computer-vision")
    service_version: str = os.getenv("CV_SERVICE_VERSION", "0.2.0")
    environment: str = os.getenv("CV_ENVIRONMENT", "development")
    api_key: str = os.getenv("CV_SERVICE_API_KEY", "")
    max_upload_bytes: int = int(os.getenv("CV_MAX_UPLOAD_MB", "15")) * 1024 * 1024
    max_decoded_pixels: int = int(os.getenv("CV_MAX_DECODED_PIXELS", "30000000"))
    preview_max_long_edge: int = int(os.getenv("CV_PREVIEW_MAX_LONG_EDGE", "1536"))
    log_level: str = os.getenv("CV_LOG_LEVEL", "INFO")
    # Phase 02 Segmentation Configuration
    segmentation_provider: str = os.getenv("CV_SEGMENTATION_PROVIDER", "grounded-sam2")
    detector_model_id: str = os.getenv(
        "CV_DETECTOR_MODEL_ID", "IDEA-Research/grounding-dino-tiny"
    )
    segmentation_model_id: str = os.getenv(
        "CV_SEGMENTATION_MODEL_ID", "facebook/sam2.1-hiera-tiny"
    )
    segmentation_device: str = os.getenv("CV_SEGMENTATION_DEVICE", "cpu")
    segmentation_cache_dir: str = os.getenv("CV_SEGMENTATION_CACHE_DIR", "")
    cpu_threads: int = int(os.getenv("CV_CPU_THREADS", "4"))
    allowed_origins: list[str] = field(
        default_factory=lambda: [
            o.strip()
            for o in os.getenv(
                "CV_ALLOWED_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000"
            ).split(",")
            if o.strip()
        ]
    )


def get_settings() -> Settings:
    return Settings(
        service_name=os.getenv("CV_SERVICE_NAME", "intioss-computer-vision"),
        service_version=os.getenv("CV_SERVICE_VERSION", "0.2.0"),
        environment=os.getenv("CV_ENVIRONMENT", "development"),
        api_key=os.getenv("CV_SERVICE_API_KEY", ""),
        max_upload_bytes=int(os.getenv("CV_MAX_UPLOAD_MB", "15")) * 1024 * 1024,
        max_decoded_pixels=int(os.getenv("CV_MAX_DECODED_PIXELS", "30000000")),
        preview_max_long_edge=int(os.getenv("CV_PREVIEW_MAX_LONG_EDGE", "1536")),
        log_level=os.getenv("CV_LOG_LEVEL", "INFO"),
        segmentation_provider=os.getenv("CV_SEGMENTATION_PROVIDER", "grounded-sam2"),
        detector_model_id=os.getenv(
            "CV_DETECTOR_MODEL_ID", "IDEA-Research/grounding-dino-tiny"
        ),
        segmentation_model_id=os.getenv(
            "CV_SEGMENTATION_MODEL_ID", "facebook/sam2.1-hiera-tiny"
        ),
        segmentation_device=os.getenv("CV_SEGMENTATION_DEVICE", "cpu"),
        segmentation_cache_dir=os.getenv("CV_SEGMENTATION_CACHE_DIR", ""),
        cpu_threads=int(os.getenv("CV_CPU_THREADS", "4")),
        allowed_origins=[
            o.strip()
            for o in os.getenv(
                "CV_ALLOWED_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000"
            ).split(",")
            if o.strip()
        ],
    )
