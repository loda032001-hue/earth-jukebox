"""Composiciones guardadas (Supabase)."""

from typing import Annotated
from datetime import UTC, datetime
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException

from app.core.auth import AuthContext, require_auth
from app.schemas.user_data import CompositionCreate, CompositionUpdate

router = APIRouter(prefix="/compositions", tags=["compositions"])


@router.get("")
async def list_compositions(auth: Annotated[AuthContext, Depends(require_auth)]) -> list[dict]:
    try:
        res = (
            auth.client.table("compositions")
            .select("*")
            .eq("user_id", auth.user_id)
            .order("updated_at", desc=True)
            .execute()
        )
    except Exception as exc:
        raise HTTPException(status_code=502, detail="No se pudieron consultar las composiciones") from exc
    return res.data or []


@router.post("")
async def save_composition(
    payload: CompositionCreate,
    auth: Annotated[AuthContext, Depends(require_auth)],
) -> dict:
    try:
        res = auth.client.table("compositions").insert(
            {"user_id": auth.user_id, "name": payload.name, "data": payload.data}
        ).execute()
    except Exception as exc:
        raise HTTPException(status_code=502, detail="No se pudo guardar la composición") from exc
    return {"ok": True, "data": res.data}


@router.put("/{composition_id}")
async def update_composition(
    composition_id: UUID,
    payload: CompositionUpdate,
    auth: Annotated[AuthContext, Depends(require_auth)],
) -> dict:
    changes = payload.model_dump(exclude_unset=True, exclude_none=True)
    if not changes:
        raise HTTPException(status_code=400, detail="No hay cambios para guardar")
    changes["updated_at"] = datetime.now(UTC).isoformat()
    try:
        res = (
            auth.client.table("compositions")
            .update(changes)
            .eq("id", str(composition_id))
            .eq("user_id", auth.user_id)
            .execute()
        )
    except Exception as exc:
        raise HTTPException(status_code=502, detail="No se pudo actualizar la composición") from exc
    if not res.data:
        raise HTTPException(status_code=404, detail="Composición no encontrada")
    return {"ok": True, "data": res.data}


@router.delete("/{composition_id}")
async def delete_composition(
    composition_id: UUID,
    auth: Annotated[AuthContext, Depends(require_auth)],
) -> dict:
    try:
        auth.client.table("compositions").delete().eq("id", str(composition_id)).eq("user_id", auth.user_id).execute()
    except Exception as exc:
        raise HTTPException(status_code=502, detail="No se pudo eliminar la composición") from exc
    return {"ok": True}
