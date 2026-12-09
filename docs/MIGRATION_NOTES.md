# Auditoría y Notas de Migración (Legacy → React + TypeScript + PNPM)

Este documento resume el análisis técnico realizado sobre el proyecto original y todos los cambios, limpiezas y correcciones aplicadas durante la migración a **v2.0.0**.

---

## 1. Problemas Detectados en la Estructura Original

1. **Duplicación masiva de código:**
   - Existía una carpeta completa duplicada (`dtowin-tournaments-main/`) con versiones antiguas de casi todo el sitio.
   - Había archivos paralelos haciendo lo mismo (`tournaments.js`, `admin-panel-tournaments.js`, `admin-torneos.js`, `torneos.js`; `admin-badges.html` vs `admin-badges-nuevo.html`; `admin/admin-panel.js` vs `assets/js/admin-panel.js`).
   - Archivos vacíos de 0 bytes (`admin-challonge-linker.js`, `admin-panel-results.js`, `challonge-check-in.js`).
   - Archivos ajenos al proyecto (calculadoras de física/matemáticas `calcu-mru`, `mortero`, `matematicas-notas`, `e621`).
2. **Mezcla de SDKs de Firebase y configuración repetida:**
   - Se mezclaba Firebase v9 modular por CDN con Firebase v8 compat global en el mismo repositorio e incluso dentro de un mismo archivo (`leaderboard.js`).
   - La configuración de Firebase estaba copiada manualmente en más de 10 archivos HTML/JS.
3. **NPM en lugar de PNPM:**
   - Existían `package-lock.json` en raíz y en `functions/`.
4. **Bugs críticos encontrados y corregidos:**
   - **UID de administrador con typo en `admin-panel-badges.js`:** tenía `...SA4Net2` en lugar de `...SAsNet2`.
   - **Edición y borrado rotos en `admin-panel-banners.js`:** los IDs del DOM (`#bannerFormTitle`, `#submitBannerButton`, `h3`) no coincidían con `admin-banners.html` (`#modalTitle`, `#guardarBannerBtn`, `<tr>`), y los contadores de estadísticas nunca se poblaban.
   - **Página faltante `admin-configuracion.html`:** enlazada en todo el menú lateral pero inexistente; `admin-panel-config.js` además tenía un `SyntaxError` (export duplicado) y usaba `updateDoc(..., { merge: true })` (inválido en v9).
   - **Estado `Check In` ausente en `admin-torneos.html`:** los administradores no podían cambiar un torneo a estado `Check In` desde el formulario activo.
   - **Fechas desordenadas en `tournaments.js` y `admin-panel.js`:** el formulario guardaba `fechaHora`, pero la tabla y el dashboard leían `fecha`.
   - **Selector de badges en torneos ignoraba `imageData`:** solo leía `imageUrl`, haciendo invisibles los badges creados en Base64.
   - **Emparejamientos rotos en `admin-resultados.html`:** el modal fue borrado del HTML, causando `TypeError` al pulsarlo.
   - **Doble sincronización con Challonge:** `resultadosSincronizados` no se verificaba antes de incrementar puntos/victorias, y se enviaba una API key hardcodeada a través del proxy público `api.allorigins.win`.
   - **Error de sintaxis en `functions/index.js`:** líneas 318-348 contenían un bloque suelto fuera de función producto de un merge roto, y la línea 377 tenía backticks escapados (`\``).
   - **Redirecciones rotas en `/admin/*`:** varios scripts redirigían a `index.html` (resolviendo a `/admin/index.html`, inexistente) en vez de `/`.
   - **Inconsistencia en ID de usuario:** `perfil.js` creaba usuarios con `.add()` mientras otras partes accedían por `doc(db, 'usuarios', uid)`.

---

## 2. Mejoras Implementadas en v2.0.0

- Migración integral a **React 19 + TypeScript estricto + Vite 6 + Tailwind CSS v4 + PNPM 12**.
- Eliminación total de archivos duplicados, vacíos, ajenos y `package-lock.json`.
- Centralización de Firebase Modular v11 en `src/config/firebase.ts` y capa tipada en `src/services/`.
- Resolución híbrida de usuarios (`findUserDocRefAndSnap`) para compatibilidad total con documentos legacy y nuevos.
- Compresión automática con HTML5 Canvas para fotos de perfil, badges y banners (evitando exceder el límite de 1 MiB en Firestore).
- Implementación completa y funcional de los 7 módulos de administración (incluyendo `Configuración` y `Emparejamientos`).
- Corrección completa de `functions/index.js` con headers CORS y protección contra doble sincronización de Challonge.
- Actualización de `netlify.toml` y `.github/workflows/static.yml` para despliegue moderno con PNPM.
