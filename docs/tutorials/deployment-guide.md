# Guía de despliegue — Earth Jukebox

## 1. Preparar variables de entorno

Backend (en el proveedor o `.env` local):
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `CORS_ORIGINS` = URL del frontend desplegado (ej. `https://earth-jukebox.netlify.app`)
- `CORS_ORIGIN_REGEX` = patrón restringido para los Deploy Previews del sitio Netlify.
- `FRONTEND_URL` = URL pública del frontend, sin barra final.
- `NASA_POWER_BASE_URL=https://power.larc.nasa.gov/api`

Frontend: edita `frontend/config.js`:
```js
window.EJ_API_BASE = "https://tu-backend.onrender.com";
```

## 2. Backend (FastAPI) — Render (ejemplo)

El repositorio incluye `render.yaml` en la raíz. Para un despliegue nuevo, crea un Blueprint en Render y conecta el repositorio. Para reparar el servicio existente, comprueba que coincida con estos valores:

1. Rama de producción: `main` después de integrar la rama aprobada.
2. Root directory: `backend`.
3. Build command: `pip install -r requirements.txt`.
4. Start command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`.
5. Health check: `/api/health`.
6. Configura en el panel las variables marcadas con `sync: false` en `render.yaml`.
7. Despliega y revisa los logs antes de conectar el frontend.

En Supabase Auth → URL Configuration, configura `FRONTEND_URL` como Site URL y permite como redirect URL `FRONTEND_URL/pages/account.html` para la recuperación de contraseña.

Alternativa: Railway (similar).

## 3. Frontend (estático) — Netlify/Vercel

1. En Netlify → Add new site → Import from Git (o drag & drop la carpeta `frontend/`).
2. Publish directory: `frontend`.
3. Deploy.

## 4. Base de datos

1. Aplica `database/migrations/0001_initial_schema.sql` en Supabase (SQL Editor).
2. Configura las variables de Supabase en `backend/.env`.
3. Desde `backend/`, ejecuta `python scripts/seed_database.py`.
4. Verifica que existan 13 categorías, 6 sonidos y 3 variables científicas.

La siembra usa identificadores estables y operaciones `upsert`, por lo que se puede repetir sin crear duplicados.

## 5. Verificación post-despliegue

- `https://tu-backend/api/health` → `{"status":"ok", ...}`.
- Abrir frontend → probar login, catálogo, mapa, sonificación.
- Confirmar que `frontend/config.js` apunta al backend validado.
- No declarar el despliegue operativo si salud, catálogo o recursos estáticos devuelven errores.
- Revisar CORS si hay errores de red.

## 6. Seguridad

- No subir `.env`.
- La `service_role` solo en el backend.
- Revisar RLS en Supabase.
