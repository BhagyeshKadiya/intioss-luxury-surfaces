from enum import Enum


class ErrorCode(str, Enum):
    INVALID_IMAGE = "INVALID_IMAGE"
    UNSUPPORTED_FORMAT = "UNSUPPORTED_FORMAT"
    IMAGE_TOO_LARGE = "IMAGE_TOO_LARGE"
    IMAGE_DECODE_FAILED = "IMAGE_DECODE_FAILED"
    UNAUTHORIZED_REQUEST = "UNAUTHORIZED_REQUEST"
    SERVICE_UNAVAILABLE = "SERVICE_UNAVAILABLE"
    REQUEST_TIMEOUT = "REQUEST_TIMEOUT"
    CAPABILITY_NOT_IMPLEMENTED = "CAPABILITY_NOT_IMPLEMENTED"
    INTERNAL_PROCESSING_ERROR = "INTERNAL_PROCESSING_ERROR"
    # Phase 02 Semantic Detection Failure Codes
    MODEL_NOT_CONFIGURED = "MODEL_NOT_CONFIGURED"
    MODEL_LOAD_FAILED = "MODEL_LOAD_FAILED"
    MODEL_INFERENCE_FAILED = "MODEL_INFERENCE_FAILED"
    MODEL_LICENSE_NOT_APPROVED = "MODEL_LICENSE_NOT_APPROVED"
    NO_COMPATIBLE_SURFACE = "NO_COMPATIBLE_SURFACE"
    LOW_CONFIDENCE_DETECTION = "LOW_CONFIDENCE_DETECTION"
    INVALID_SURFACE_MASK = "INVALID_SURFACE_MASK"


class CVServiceError(Exception):
    """Structured domain error that never exposes internal stack traces or file paths."""

    def __init__(
        self,
        code: ErrorCode,
        message: str,
        status_code: int = 400,
    ) -> None:
        super().__init__(message)
        self.code = code
        self.message = message
        self.status_code = status_code
