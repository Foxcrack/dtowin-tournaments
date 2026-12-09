# Dtowin Torneos

Plataforma competitiva de gestión y participación en torneos construida con **React 19**, **TypeScript**, **Vite**, **Tailwind CSS v4**, **Firebase** y **PNPM**.

---

## Características Principales

### Frontend Público
- **Torneos en tiempo real (`/`):** Agrupados por estado (`En Progreso`, `Abierto`, `Check In`, `Próximamente`), con horarios adaptados automáticamente a la zona horaria del usuario, contador de inscritos en vivo, lista filtrable de participantes (Todos / Confirmados / Pendientes) y enlaces a brackets.
- **Inscripción inteligente con TETR.IO:** Autocompleta usuarios vinculados, consulta la API pública de TETR.IO (vía Netlify Function), muestra rango y TR, valida el `rankCap` del torneo y vincula la cuenta automáticamente al perfil.
- **Check-in y Challonge:** Confirmación y cancelación de asistencia en tiempo real, con sincronización opcional vía Firebase Cloud Functions.
- **Leaderboard Global (`/leaderboard`):** Ranking completo con desempate determinista, buscador, medallas, contadores de badges/victorias y banners diagonales personalizados.
- **Perfil de Jugador (`/perfil` y `/perfil?uid=...`):** Perfil propio y público con estadísticas, pestañas de **Badges**, **Historial de Torneos** y **Cuentas de Juego (TETR.IO)**, además de edición de nombre, compresión automática de avatar, selección de banner y vinculación **Discord OAuth2**.
- **Utilidades:** Términos y condiciones (`/terminos`), Callback OAuth de Discord (`/discord-callback`) y Verificador de UID (`/verificar-uid`).

### Panel de Administración (`/admin`)
Protegido por lista de `VITE_ADMIN_UIDS` y/o campo `isHost: true` en Firestore:
- **Dashboard (`/admin`):** Métricas globales (usuarios, torneos activos, badges otorgados) y tabla de torneos próximos.
- **Torneos (`/admin/torneos`):** CRUD completo, selector de todos los estados (incluyendo `Check In`), cambio rápido de estado, rank cap TETR.IO, puntos por posición, banner, badges de premiación y vinculación con Challonge.
- **Participantes (`/admin/participantes`):** Búsqueda por nombre/correo/UID, toggle de rol `Host`, ajuste de puntos (`+`/`-`), expulsión de torneos y asignación/retiro de badges.
- **Badges (`/admin/badges`):** CRUD con íconos vectoriales o imágenes comprimidas automáticamente y borrado en cascada de referencias.
- **Banners (`/admin/banners`):** CRUD completo con estadísticas, vista previa, compresión automática, orden y toggle de visibilidad.
- **Resultados (`/admin/resultados`):** Edición de puntos, posiciones (`#1`, `no_clasificado`, `descalificado`, etc.), victorias/derrotas, check-in, registro de **emparejamientos (match pairings)** y sincronización segura con Challonge (protegida contra doble ejecución).
- **Configuración (`/admin/configuracion`):** Ajustes generales (`config/site`), preferencias de notificación y exportación de respaldo completo en JSON.

---

## Requisitos Previos

- **Node.js** `>= 20.0.0` (recomendado `22.x`)
- **PNPM** `>= 9.0.0` (**este repositorio utiliza exclusivamente PNPM, no NPM**)

---

## Instalación y Desarrollo Local

```bash
# 1. Instalar dependencias con PNPM
pnpm install

# 2. (Opcional) Copiar variables de entorno para personalizar claves/endpoints
cp .env.example .env

# 3. Iniciar servidor de desarrollo
pnpm dev
```

### Scripts disponibles

| Comando | Descripción |
| :--- | :--- |
| `pnpm dev` | Inicia Vite en modo desarrollo con HMR |
| `pnpm typecheck` | Ejecuta validación estricta de TypeScript (`tsc -b --noEmit`) |
| `pnpm build` | Valida tipos y genera el bundle optimizado en `dist/` |
| `pnpm preview` | Sirve localmente la compilación de producción (`dist/`) |
| `pnpm lint` | Analiza el código con ESLint 9 + reglas de React Hooks y TypeScript |

---

## Estructura del Repositorio

```text
dtowin-tournaments/
├── api/                     # Netlify Serverless Functions (Discord OAuth, TETR.IO proxy)
├── docs/                    # Documentación técnica detallada
├── functions/               # Firebase Cloud Functions (Challonge & Discord)
├── public/images/           # Activos estáticos públicos (logo y mascota)
├── src/
│   ├── components/          # UI reutilizable (layout, common, tournaments, leaderboard)
│   ├── config/              # Firebase, constantes de dominio y Discord OAuth
│   ├── contexts/            # AuthContext y ToastContext
│   ├── pages/
│   │   ├── public/          # Vistas públicas (Home, Leaderboard, Perfil, Callback, etc.)
│   │   └── admin/           # Vistas del panel de administración
│   ├── services/            # Capa de acceso a datos (Firestore, TETR.IO, Discord, Challonge)
│   ├── types/               # Interfaces y tipos TypeScript estrictos
│   └── utils/               # Fechas/zonas horarias, compresión de imágenes y formateo
├── firebase.json            # Configuración de Firestore y Cloud Functions
├── firestore.rules          # Reglas de seguridad de Firestore
├── firestore.indexes.json   # Índices compuestos de Firestore
├── netlify.toml             # Build PNPM + Functions + SPA redirects
└── package.json             # Dependencias y scripts PNPM
```

---

## Documentación Detallada

- [Arquitectura y Sistema de Diseño](docs/ARCHITECTURE.md)
- [Esquema de Datos en Firestore](docs/FIRESTORE_SCHEMA.md)
- [Integraciones (Firebase, Discord, TETR.IO, Challonge)](docs/INTEGRATIONS.md)
- [Guía de Despliegue (Netlify, GitHub Pages y Cloud Functions)](docs/DEPLOYMENT.md)
- [Notas de Migración y Auditoría Legacy → React/TS/PNPM](docs/MIGRATION_NOTES.md)
