from datetime import datetime
from typing import Optional, Any
from pydantic import BaseModel, ConfigDict, Field, field_validator

ALLOWED_GIT_PREFIXES = ("https://", "http://", "ssh://", "git@")

def _validate_git_url_str(value: str) -> str:
    cleaned = value.strip()
    if not cleaned:
        raise ValueError("Repository URL cannot be empty")
    if not cleaned.startswith(ALLOWED_GIT_PREFIXES):
        raise ValueError("Repository URL must use http://, https://, ssh://, or git@")
    if any(ch.isspace() for ch in cleaned):
        raise ValueError("Repository URL must not contain whitespace")
    return cleaned

class GitUrlAnalysisRequest(BaseModel):
    repo_url: str
    access_token: Optional[str] = None
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    starter_repo_url: Optional[str] = None
    clone_timeout_seconds: Optional[int] = Field(None, ge=10, le=600, description="Optional clone timeout in seconds (10 to 600)")

    @field_validator("repo_url")
    @classmethod
    def check_repo_url(cls, v: str) -> str:
        return _validate_git_url_str(v)

    @field_validator("starter_repo_url")
    @classmethod
    def check_starter_repo_url(cls, v: Optional[str]) -> Optional[str]:
        if v is None or not v.strip():
            return None
        return _validate_git_url_str(v)

class AnalysisItemResponse(BaseModel):
    id: int
    user_id: int
    input_type: str
    source: str
    mode: str
    status: str
    error_message: Optional[str] = None
    options: Optional[dict[str, Any]] = None
    created_at: datetime
    finished_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)

    @field_validator("options")
    @classmethod
    def redact_access_token(cls, v: Optional[dict[str, Any]]) -> Optional[dict[str, Any]]:
        if isinstance(v, dict) and "access_token" in v:
            cleaned = dict(v)
            cleaned.pop("access_token", None)
            return cleaned
        return v
