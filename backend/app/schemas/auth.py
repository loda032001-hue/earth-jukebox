"""Esquemas de autenticación."""

from typing import Any

from pydantic import BaseModel, Field


EMAIL_PATTERN = r"^[^@\s]+@[^@\s]+\.[^@\s]+$"


class AuthCredentials(BaseModel):
    email: str = Field(min_length=5, max_length=320, pattern=EMAIL_PATTERN)
    password: str = Field(min_length=8, max_length=128)


class AuthResponse(BaseModel):
    access_token: str = ""
    refresh_token: str = ""
    expires_in: int | None = None
    user_id: str = ""
    email: str | None = None
    message: str | None = None


class ProfileResponse(BaseModel):
    user_id: str
    email: str | None = None
    display_name: str | None = None
    preferences: dict[str, Any] = Field(default_factory=dict)


class RefreshRequest(BaseModel):
    refresh_token: str = Field(min_length=8, max_length=4096)


class PasswordRecoveryRequest(BaseModel):
    email: str = Field(min_length=5, max_length=320, pattern=EMAIL_PATTERN)


class PasswordUpdateRequest(BaseModel):
    password: str = Field(min_length=8, max_length=128)


class ProfileUpdate(BaseModel):
    display_name: str | None = Field(default=None, max_length=80)
    preferences: dict[str, Any] = Field(default_factory=dict)
