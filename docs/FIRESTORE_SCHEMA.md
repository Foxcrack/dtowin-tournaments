# Esquema de Datos en Firestore

Este documento detalla las colecciones utilizadas por Dtowin Torneos y cómo la versión en TypeScript mantiene compatibilidad con documentos legacy.

---

## 1. `usuarios/{docId}`

- **Nota de compatibilidad:** Los nuevos usuarios se crean usando su Firebase Auth UID como `docId`. Para usuarios creados en versiones anteriores con ID autogenerado, `findUserDocRefAndSnap(uid)` intenta primero acceso directo `usuarios/{uid}` y luego fallback `where("uid", "==", uid)`.

| Campo | Tipo | Descripción |
| :--- | :--- | :--- |
| `uid` | `string` | UID de Firebase Auth |
| `email` | `string` | Correo electrónico |
| `nombre` | `string` | Nombre visible (fallback: `displayName` / `email`) |
| `photoURL` / `photoData` | `string \| null` | URL o imagen JPEG comprimida en Base64 |
| `bannerId` | `string \| null` | ID de documento en la colección `banners` |
| `puntos` | `number` | Puntos acumulados en el leaderboard |
| `victorias` | `number` | Torneos ganados (1er lugar) |
| `isHost` | `boolean` | Otorga acceso al panel administrativo |
| `discord` | `object \| null` | `{ id, username, avatar, discriminator, connectedAt }` |
| `gameAccounts.tetrio` | `object` | `{ gameId: 'tetrio', username, userId, rank, tr, avatarUrl, updatedAt }` |
| `badges` | `Record<badgeId, object>` | Mapa de badges otorgados `{ dateAwarded, awardedBy, reason? }` |
| `torneos` / `torneosJugados` | `string[]` | Referencias históricas de torneos jugados |
| `createdAt`, `updatedAt`, `ultimoLogin` | `Timestamp` | Metadatos de auditoría |

---

## 2. `torneos/{torneoId}`

| Campo | Tipo | Descripción |
| :--- | :--- | :--- |
| `nombre` | `string` | Título del torneo |
| `descripcion` | `string` | Reglas y detalles |
| `juego` | `string` | `'tetrio'` o `'general'` |
| `rankCap` | `string \| null` | Rango máximo TETR.IO permitido (`d`..`x+`) |
| `estado` | `string` | `'Próximamente' \| 'Abierto' \| 'Check In' \| 'En Progreso' \| 'Finalizado'` |
| `visible` | `boolean` | Si es `false`, se oculta de la vista pública |
| `fechaHora` | `Timestamp` | Fecha y hora UTC del evento (también se escribe `fecha` para compatibilidad con índices/legacy) |
| `capacidad` | `number \| null` | Límite opcional de participantes |
| `bannerId` | `string \| null` | ID en `banners` o URL directa |
| `bracketsLink` | `string` | Enlace externo a brackets |
| `twitchLink` | `string` | Enlace o canal de Twitch donde se transmite el torneo |
| `discordLink` | `string` | Enlace de invitación al servidor/canal de Discord del torneo |
| `puntosPosicion` | `{ 1, 2, 3 }` | Puntos configurados para el podio |
| `challonge` | `object \| null` | `{ url, slug, username, apiKey?, linkedAt, status }` |
| `resultadosSincronizados` | `boolean` | Evita doble sincronización de puntos con Challonge |
| `timeZoneCreador` | `string` | Zona horaria IANA del organizador |

### Subcolección: `torneos/{torneoId}/inscripciones/{userId}`

Es la **fuente única de verdad** para inscripciones, check-in, resultados individuales y emparejamientos.

| Campo | Tipo | Descripción |
| :--- | :--- | :--- |
| `userId` | `string` | UID del jugador (coincide con el ID del documento) |
| `userName`, `userEmail`, `userPhoto` | `string` | Datos snapshot del jugador |
| `juego` | `string` | Categoría de juego del torneo |
| `gameUsername` | `string` | Nick dentro del juego (validado en TETR.IO si aplica) |
| `discordUsername` | `string` | Contacto en Discord |
| `gameRank`, `gameRankIconUrl`, `gameTr` | `string \| number \| null` | Datos verificados de TETR.IO |
| `estado` | `'inscrito' \| 'desinscrito'` | Estado de inscripción |
| `asistenciaConfirmada` | `boolean` | Confirmación de Check-in |
| `puntos` | `number` | Puntos obtenidos en este torneo |
| `posicion` | `number \| string \| null` | Posición final (`1`, `2`, `'no_clasificado'`, `'descalificado'`) |
| `victorias`, `derrotas` | `number` | Marcador global en el torneo |
| `emparejamientos` | `MatchPairing[]` | Historial de partidas registradas contra otros participantes |

---

## 3. `badges/{badgeId}` y `tournament_badges/{id}`

- **`badges`:** `{ nombre, descripcion, color, icono, imageData, imageUrl, createdBy, createdAt, updatedAt }`.
- **`tournament_badges`:** Relación entre torneos y badges de premiación `{ tournamentId, badgeId, position: 'first' | 'second' | 'top3' | 'all' }`.

---

## 4. `banners/{bannerId}`

- `{ nombre, descripcion, url, orden, visible, imageData, imageUrl, clicks, createdBy, createdAt, updatedAt }`.
- Las imágenes subidas desde el panel se comprimen automáticamente en el navegador con Canvas (`maxWidth: 1280`, JPEG) para mantenerse muy por debajo del límite de 1 MiB por documento de Firestore.

---

## 5. `config/site`

- Almacena la configuración general de la plataforma (`siteName`, `logoUrl`, `primaryColor`, `siteDescription`, `adminEmail`, `notifications`, `automaticBackup`).
- **Nota sobre `firestore.rules`:** El archivo `firestore.rules` existente no incluye aún una regla para la colección `config/{docId}`. Para habilitar la escritura desde `/admin/configuracion` en producción, añade una regla restringida a `isAdminOrHost()`.
