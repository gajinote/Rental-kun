"""API Key authentication"""
from fastapi import Security, HTTPException, status
from fastapi.security import APIKeyHeader
from config import settings

api_key_header = APIKeyHeader(name="X-API-Key", auto_error=False)


async def verify_api_key(api_key: str = Security(api_key_header)):
    """Verify API key.

    - DEBUG=True かつ API_KEY 未設定: 認証スキップ（開発専用）
    - DEBUG=False かつ API_KEY 未設定: 500 エラー（本番設定漏れを検出）
    - API_KEY 設定済み: ヘッダー値を検証
    """
    if not settings.api_key:
        if settings.debug:
            return api_key
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Server misconfiguration: API_KEY is not set",
        )

    if api_key != settings.api_key:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid API Key",
            headers={"WWW-Authenticate": "Bearer"},
        )

    return api_key
