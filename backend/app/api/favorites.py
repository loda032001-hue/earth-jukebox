"""Favoritos persistentes (Supabase)."""

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException

from app.core.auth import AuthContext, require_auth
from app.schemas.user_data import FavoriteCreate

router = APIRouter(prefix="/favorites", tags=["favorites"])


@router.get("")
async def list_favorites(auth: Annotated[AuthContext, Depends(require_auth)]) -> list[dict]:
    try:
        res = (
            auth.client.table("favorites")
            .select("id,sound_id,created_at,natural_sounds(*,sound_categories(slug))")
            .eq("user_id", auth.user_id)
            .order("created_at", desc=True)
            .execute()
        )
    except Exception as exc:
        raise HTTPException(status_code=502, detail="No se pudieron consultar los favoritos") from exc
    favorites = []
    for row in res.data or []:
        favorite = dict(row)
        sound = favorite.pop("natural_sounds", None)
        if sound:
            category = sound.pop("sound_categories", None) or {}
            sound["category"] = category.get("slug", "other")
        favorite["sound"] = sound
        favorites.append(favorite)
    return favorites


@router.post("")
async def add_favorite(
    payload: FavoriteCreate,
    auth: Annotated[AuthContext, Depends(require_auth)],
) -> dict:
    try:
        res = auth.client.table("favorites").insert(
            {"user_id": auth.user_id, "sound_id": str(payload.sound_id)}
        ).execute()
    except Exception as exc:
        code = getattr(exc, "code", None)
        if code == "23505":
            raise HTTPException(status_code=409, detail="El sonido ya está en favoritos") from exc
        if code == "23503":
            raise HTTPException(status_code=404, detail="Sonido no encontrado") from exc
        raise HTTPException(status_code=502, detail="No se pudo guardar el favorito") from exc
    return {"ok": True, "data": res.data}


@router.delete("/{sound_id}")
async def remove_favorite(
    sound_id: UUID,
    auth: Annotated[AuthContext, Depends(require_auth)],
) -> dict:
    try:
        auth.client.table("favorites").delete().eq("user_id", auth.user_id).eq("sound_id", str(sound_id)).execute()
    except Exception as exc:
        raise HTTPException(status_code=502, detail="No se pudo eliminar el favorito") from exc
    return {"ok": True}
