# Estado actual — Earth Jukebox

Última revisión: 2026-11-12.

## Resumen

Earth Jukebox es un prototipo funcional en proceso de estabilización. La estructura general es aprovechable, pero no debe declararse listo para producción hasta completar seguridad, persistencia real, pruebas de navegador y validación del despliegue.

## Verificado localmente

- Backend FastAPI ejecutable.
- 19 pruebas backend aprobadas y 2 omitidas por depender de Supabase.
- Catálogo, geografía, comparación y sonificación básica disponibles por API.
- Sintaxis de módulos JavaScript válida.
- Validación estructural del frontend incorporada a CI.
- Migración inicial de Supabase y políticas RLS presentes en el repositorio.
- Endpoints protegidos autenticados mediante `Authorization: Bearer`.
- Favoritos y composiciones ejecutados con el JWT del usuario y sujetos a RLS.
- Renderizado inseguro corregido en composiciones, favoritos y popups del mapa.
- Esquema Supabase aplicado en el proyecto activo con 12 tablas y RLS.
- Catálogo Supabase sembrado con 13 categorías, 2 fuentes y 6 grabaciones.
- Metadatos científicos sembrados: NASA POWER, 3 variables y 3 reglas.
- Endpoints de sonidos y geografía conectados a Supabase; semillas locales solo como respaldo de desarrollo.
- Favoritos integrados en el catálogo con alta, listado enriquecido y eliminación.
- Composiciones con creación, carga en el motor, actualización y eliminación.
- Flujos privados verificados de extremo a extremo con RLS y un usuario temporal eliminado al finalizar.
- Perfil persistente con nombre y preferencias de audio/movimiento.
- Renovación automática mediante refresh token y cierre global de sesión.
- Recuperación y cambio de contraseña implementados con respuesta anti-enumeración.
- Supabase Auth configurado con Site URL y redirect de recuperación hacia la página de cuenta publicada.

## Estado del despliegue

- La rama de desarrollo es `redesign/earth-jukebox-2.0`; todavía no está integrada en `main`.
- El frontend principal de Netlify sirve una versión anterior a esta rama.
- El 2026-11-11, el backend público de Render respondió HTTP 503.
- `render.yaml` documenta desde ahora la configuración reproducible esperada del backend.

El estado externo debe volver a comprobarse después de desplegar la rama aprobada.

## Funcionalidades parciales

- La sonificación aplica promedios a parámetros estáticos; no reproduce la evolución temporal completa de las series.
- El perfil de usuario continúa en construcción.
- El mapa tiene pocas grabaciones geolocalizadas y con precisión aproximada.

## Riesgos prioritarios

1. La sesión aún se almacena en `localStorage`; una futura versión puede migrar a cookies HttpOnly con protección CSRF.
2. Falta de rate limiting y validación estricta de entradas científicas.
3. Ausencia de pruebas automatizadas de navegador en CI.
4. Documentos históricos que pueden contradecir el estado actual.

## Siguiente orden de trabajo

1. Estabilizar y validar despliegues.
2. Mejorar la sonificación temporal y la experiencia de audio.
3. Añadir pruebas de navegador, accesibilidad, rendimiento y observabilidad.
