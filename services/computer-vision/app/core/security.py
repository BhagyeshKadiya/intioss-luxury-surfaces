import hmac
from fastapi import Header
from .config import get_settings
from .errors import CVServiceError, ErrorCode


async def verify_api_key(
    x_api_key: str | None = Header(default=None, alias="X-API-Key"),
) -> str:
    """
    Constant-time server-to-server API key verification.
    Fails closed whenever CV_SERVICE_API_KEY is unset or does not match.
    """
    settings = get_settings()
    expected = settings.api_key.strip()
    if not expected:
        raise CVServiceError(
            code=ErrorCode.UNAUTHORIZED_REQUEST,
            message="Computer vision service API key is not configured.",
            status_code=401,
        )
    if not x_api_key or not hmac.compare_digest(x_api_key.strip(), expected):
        raise CVServiceError(
            code=ErrorCode.UNAUTHORIZED_REQUEST,
            message="Unauthorized computer vision service request.",
            status_code=401,
        )
    return "authorized"
