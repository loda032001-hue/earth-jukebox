"""Rutas de autenticación (Supabase Auth)."""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException

from app.core.auth import AuthContext, require_auth
from app.core.config import settings
from app.core.supabase import get_service_client, get_supabase_client
from app.schemas.auth import (
    AuthCredentials,
    AuthResponse,
    PasswordRecoveryRequest,
    PasswordUpdateRequest,
    ProfileResponse,
    ProfileUpdate,
    RefreshRequest,
)

router = APIRouter(prefix="/auth", tags=["auth"])


def _auth_response(response) -> AuthResponse:
    if not response.user or not response.session:
        raise HTTPException(status_code=401, detail="No se pudo crear la sesión")
    return AuthResponse(
        access_token=response.session.access_token,
        refresh_token=response.session.refresh_token,
        expires_in=response.session.expires_in,
        user_id=response.user.id,
        email=response.user.email,
    )


@router.post("/signup", response_model=AuthResponse)
async def signup(creds: AuthCredentials) -> AuthResponse:
    client = get_supabase_client()
    if client is None:
        raise HTTPException(status_code=503, detail="Supabase no configurado")
    try:
        res = client.auth.sign_up({"email": creds.email, "password": creds.password})
    except Exception as exc:
        raise HTTPException(status_code=400, detail="No se pudo completar el registro") from exc
    if not res.user:
        raise HTTPException(status_code=400, detail="No se pudo crear el usuario")
    if not res.session:
        return AuthResponse(
            access_token="",
            user_id=res.user.id,
            email=res.user.email,
            message="Registro creado. Confirma tu email para iniciar sesión (o desactiva la confirmación en Supabase para desarrollo).",
        )
    return _auth_response(res)


@router.post("/login", response_model=AuthResponse)
async def login(creds: AuthCredentials) -> AuthResponse:
    client = get_supabase_client()
    if client is None:
        raise HTTPException(status_code=503, detail="Supabase no configurado")
    try:
        res = client.auth.sign_in_with_password({"email": creds.email, "password": creds.password})
    except Exception as exc:
        raise HTTPException(status_code=401, detail="Credenciales inválidas") from exc
    if not res.user or not res.session:
        raise HTTPException(status_code=401, detail="Credenciales inválidas")
    return _auth_response(res)


@router.post("/refresh", response_model=AuthResponse)
async def refresh_session(payload: RefreshRequest) -> AuthResponse:
    client = get_supabase_client()
    if client is None:
        raise HTTPException(status_code=503, detail="Supabase no configurado")
    try:
        response = client.auth.refresh_session(payload.refresh_token)
    except Exception as exc:
        raise HTTPException(status_code=401, detail="La sesión no se pudo renovar") from exc
    return _auth_response(response)


@router.post("/recover")
async def recover_password(payload: PasswordRecoveryRequest) -> dict[str, str]:
    client = get_supabase_client()
    if client is None:
        raise HTTPException(status_code=503, detail="Supabase no configurado")
    redirect_to = f"{settings.frontend_url.rstrip('/')}/pages/account.html"
    try:
        client.auth.reset_password_for_email(payload.email, {"redirect_to": redirect_to})
    except Exception as exc:
        raise HTTPException(status_code=502, detail="No se pudo solicitar la recuperación") from exc
    return {"message": "Si la cuenta existe, recibirás instrucciones por email."}


@router.post("/password")
async def update_password(
    payload: PasswordUpdateRequest,
    auth: Annotated[AuthContext, Depends(require_auth)],
) -> dict[str, str]:
    service = get_service_client()
    if service is None:
        raise HTTPException(status_code=503, detail="Supabase no configurado")
    try:
        service.auth.admin.update_user_by_id(auth.user_id, {"password": payload.password})
    except Exception as exc:
        raise HTTPException(status_code=502, detail="No se pudo actualizar la contraseña") from exc
    return {"message": "Contraseña actualizada"}


@router.get("/me", response_model=ProfileResponse)
async def me(auth: Annotated[AuthContext, Depends(require_auth)]) -> ProfileResponse:
    try:
        result = auth.client.table("profiles").select("display_name,preferences").eq("user_id", auth.user_id).limit(1).execute()
    except Exception as exc:
        raise HTTPException(status_code=502, detail="No se pudo consultar el perfil") from exc
    profile = result.data[0] if result.data else {}
    return ProfileResponse(
        user_id=auth.user_id,
        email=auth.email,
        display_name=profile.get("display_name"),
        preferences=profile.get("preferences") or {},
    )


@router.put("/profile", response_model=ProfileResponse)
async def update_profile(
    payload: ProfileUpdate,
    auth: Annotated[AuthContext, Depends(require_auth)],
) -> ProfileResponse:
    row = {
        "user_id": auth.user_id,
        "display_name": payload.display_name.strip() if payload.display_name else None,
        "preferences": payload.preferences,
    }
    try:
        result = auth.client.table("profiles").upsert(row, on_conflict="user_id").execute()
    except Exception as exc:
        raise HTTPException(status_code=502, detail="No se pudo guardar el perfil") from exc
    saved = result.data[0] if result.data else row
    return ProfileResponse(
        user_id=auth.user_id,
        email=auth.email,
        display_name=saved.get("display_name"),
        preferences=saved.get("preferences") or {},
    )


@router.post("/logout")
async def logout(auth: Annotated[AuthContext, Depends(require_auth)]) -> dict[str, bool]:
    service = get_service_client()
    if service is None:
        raise HTTPException(status_code=503, detail="Supabase no configurado")
    try:
        service.auth.admin.sign_out(auth.token, "global")
    except Exception as exc:
        raise HTTPException(status_code=502, detail="No se pudo cerrar la sesión") from exc
    return {"ok": True}
