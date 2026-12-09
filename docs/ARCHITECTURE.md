# Arquitectura del Proyecto

## 1. Stack Tecnológico

- **UI Framework:** React 19 + TypeScript (modo estricto)
- **Bundler:** Vite 6 con alias de rutas `@/* -> ./src/*` y división de chunks (`firebase`, `router`, `icons`)
- **Estilos:** Tailwind CSS v4 (`@tailwindcss/vite`) + utilidades personalizadas en `src/index.css`
- **Enrutamiento:** React Router v7 (`BrowserRouter`) con soporte de `BASE_URL` y redirecciones de compatibilidad para rutas legacy `.html`
- **Iconografía:** `lucide-react` (sin dependencias de CDN externas como FontAwesome)
- **Backend as a Service:** Firebase v11 Modular SDK (`auth`, `firestore`, `storage`, `functions`)
- **Serverless:** Netlify Functions (`api/discord.js`, `api/tetrio.js`) y Firebase Cloud Functions (`functions/index.js`)
- **Gestor de paquetes:** PNPM (`pnpm-lock.yaml` + `pnpm-workspace.yaml`)

---

## 2. Capas de la Aplicación (`src/`)

```text
src/
├── config/       → Inicialización única de Firebase, constantes (ADMIN_UIDS, rangos TETR.IO) y Discord.
├── types/        → Contratos de datos estrictos para Usuario, Torneo, Inscripción, Badge, Banner y Config.
├── utils/        → Funciones puras: conversión de fechas/zonas horarias, compresión Canvas y formateo.
├── services/     → Toda la comunicación con Firestore, Cloud Functions, TETR.IO y Discord vive aquí.
├── contexts/     → Estado global de sesión (`AuthContext`) y notificaciones toast (`ToastContext`).
├── components/   → Componentes presentacionales y de dominio desacoplados de la lógica de persistencia.
└── pages/        → Composición de pantallas por área (`public/` y `admin/`).
```

### Principios clave
1. **Un solo SDK de Firebase:** Todas las páginas y servicios importan las instancias desde `@/config/firebase`. Se eliminó por completo la mezcla entre Firebase v8 compat y v9 CDN.
2. **Separación UI / Datos:** Las páginas y componentes nunca escriben queries crudas de Firestore; consumen funciones tipadas de `src/services/`.
3. **Retrocompatibilidad con datos existentes:** Los servicios toleran diferencias históricas de Firestore (por ejemplo, usuarios guardados con ID autogenerado vs. `uid`, fechas guardadas en `fecha` vs. `fechaHora`, imágenes en `imageUrl` vs. `imageData`).

---

## 3. Mapa de Rutas

| Ruta | Página | Acceso |
| :--- | :--- | :--- |
| `/` | `HomePage` | Público |
| `/leaderboard` | `LeaderboardPage` | Público |
| `/perfil`, `/perfil/:uid`, `/perfil?uid=...` | `ProfilePage` | Público / Propio |
| `/discord-callback`, `/discord-callback.html` | `DiscordCallbackPage` | Sesión activa |
| `/terminos` | `TermsPage` | Público |
| `/verificar-uid` | `VerifyUidPage` | Público |
| `/admin` | `AdminDashboardPage` | Admin / Host |
| `/admin/torneos` | `AdminTournamentsPage` | Admin / Host |
| `/admin/participantes` | `AdminParticipantsPage` | Admin / Host |
| `/admin/badges` | `AdminBadgesPage` | Admin / Host |
| `/admin/banners` | `AdminBannersPage` | Admin / Host |
| `/admin/resultados` | `AdminResultsPage` | Admin / Host |
| `/admin/configuracion` | `AdminConfigPage` | Admin / Host |

Además, se incluyen redirecciones automáticas para los enlaces históricos (`index-torneos.html`, `leaderboard-completo.html`, `perfil.html`, `terminos_condiciones.html`, `verificar-uid.html`).

---

## 4. Sistema de Diseño

- **Base oscura:** `#080b14` (público) y `#0B0F19` (panel admin)
- **Tarjetas Glassmorphism:** `.glass-card` (`rgba(15, 20, 34, 0.78)` + `backdrop-filter: blur(16px)` + borde `rgba(255,255,255,0.08)`)
- **Gradientes de marca:**
  - `.hero-gradient`: `#0d1b4b → #1a0530 → #2d0b12`
  - `.brand-gradient`: `#2563eb → #f43f5e`
  - `.profile-default-banner`: `#0042ff → #ff3000`
- **Tipografía:** `Inter` cargada desde Google Fonts.
