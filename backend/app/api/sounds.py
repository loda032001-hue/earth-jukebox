"""Rutas del catálogo de sonidos."""

from fastapi import APIRouter, HTTPException, Query

from app.schemas.sound import NaturalSound, SoundCategory, SoundListResponse
from app.services.sound_catalog import (
    get_sound,
    list_categories,
    query_sounds,
)

router = APIRouter(prefix="/sounds", tags=["sounds"])


@router.get("/categories", response_model=list[SoundCategory])
def categories() -> list[SoundCategory]:
    return list_categories()


@router.get("", response_model=SoundListResponse)
def sounds(
    category: str | None = Query(default=None),
    q: str | None = Query(default=None),
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
) -> SoundListResponse:
    items, total = query_sounds(category=category, query=q, limit=limit, offset=offset)
    return SoundListResponse(items=items, total=total)


@router.get("/{sound_id}", response_model=NaturalSound)
def sound_detail(sound_id: str) -> NaturalSound:
    sound = get_sound(sound_id)
    if sound is None:
        raise HTTPException(status_code=404, detail="Sonido no encontrado")
    return sound
