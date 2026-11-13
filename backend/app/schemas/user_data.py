"""Esquemas de datos persistentes del usuario."""

from typing import Any
from uuid import UUID

from pydantic import BaseModel, Field


class FavoriteCreate(BaseModel):
    sound_id: UUID


class CompositionCreate(BaseModel):
    name: str = Field(default="Sin nombre", min_length=1, max_length=120)
    data: dict[str, Any] = Field(default_factory=dict)


class CompositionUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=120)
    data: dict[str, Any] | None = None
