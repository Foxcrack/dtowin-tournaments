# Integraciones Externas

## 1. Firebase (Auth, Firestore, Storage y Cloud Functions)

- Toda la configuración del cliente se centraliza en `src/config/firebase.ts`.
- Se soporta sobrescritura completa mediante variables de entorno `VITE_FIREBASE_*` (ver `.env.example`).
- Los administradores se autorizan si su UID está en `VITE_ADMIN_UIDS` **o** si su documento en `usuarios` tiene `isHost: true`.

---

## 2. Discord OAuth2

Permite vincular una cuenta verificada de Discord al perfil del jugador sin exponer `DISCORD_CLIENT_SECRET` en el frontend.

### Flujo
1. Desde `/perfil` → **Editar Perfil** → **Vincular Discord**, `initiateDiscordOAuth(uid)` genera un token aleatorio CSRF (`crypto.getRandomValues`), lo guarda en `sessionStorage` junto al `uid` actual y redirige a `https://discord.com/oauth2/authorize`.
2. Discord redirige de vuelta a `/discord-callback?code=...&state=...` (también se soporta `/discord-callback.html` para enlaces legacy).
3. `DiscordCallbackPage` valida el `state`, envía `{ code, redirectUri }` a la Netlify Function `/.netlify/functions/discord` (`api/discord.js`) y guarda `{ id, username, avatar, discriminator }` en `usuarios`.

### Variables de entorno en Netlify
- `DISCORD_CLIENT_ID`
- `DISCORD_CLIENT_SECRET`

En el **Discord Developer Portal**, asegúrate de registrar el Redirect URI exacto de producción (por ejemplo `https://dtowin-tournaments.netlify.app/discord-callback`).

---

## 3. TETR.IO API Proxy & Rank Cap

- La API de TETR.IO (`https://ch.tetr.io/api`) bloquea peticiones CORS directas desde el navegador, por lo que `api/tetrio.js` actúa como proxy serverless en Netlify.
- `src/services/tetrioService.ts` intenta en orden:
  1. `/.netlify/functions/tetrio`
  2. `/api/tetrio`
  3. `VITE_TETRIO_API_URL` (por defecto la función desplegada en Netlify)
- Durante la inscripción a un torneo con `juego === 'tetrio'`:
  - Consulta rango (`rank`), `TR`, `userId` y `avatarUrl`.
  - Si el torneo tiene `rankCap`, compara el orden oficial `z < d < d+ < c- < ... < u < x < x+` y bloquea la inscripción si el rango del jugador excede el límite.
  - Vincula automáticamente la cuenta en `usuarios.gameAccounts.tetrio`.

---

## 4. Challonge (Server-side vía Firebase Cloud Functions)

Se eliminaron por completo las claves API hardcodeadas en el cliente y el proxy CORS inseguro (`api.allorigins.win` / `localhost:3000`).

Las operaciones de Challonge corren del lado del servidor en `functions/index.js`:
- `addChallongeParticipant` (HTTP POST): agrega al participante al confirmar check-in.
- `removeChallongeParticipant` (HTTP POST): remueve al participante al cancelar check-in.
- `syncChallongeTournament` (Callable v2): importa `final_rank` de Challonge, actualiza `torneos/{id}/inscripciones`, incrementa puntos/victorias en `usuarios` y marca `resultadosSincronizados: true` para impedir ejecuciones duplicadas.
