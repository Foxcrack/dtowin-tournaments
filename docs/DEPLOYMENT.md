# Guía de Despliegue

## 1. Desarrollo Local (PNPM)

```bash
pnpm install
pnpm dev
```

Si deseas probar la compilación exacta de producción:

```bash
pnpm typecheck
pnpm build
pnpm preview
```

---

## 2. Despliegue en Netlify (Recomendado)

El archivo `netlify.toml` ya está preconfigurado para:
- Ejecutar `pnpm install --frozen-lockfile && pnpm build`
- Publicar la carpeta `dist/`
- Servir las funciones serverless desde `api/` (`/api/* -> /.netlify/functions/:splat`)
- Aplicar fallback SPA (`/* -> /index.html 200`) para todas las rutas de React Router

### Variables recomendadas en Netlify Dashboard
- `DISCORD_CLIENT_ID`
- `DISCORD_CLIENT_SECRET`
- (Opcionales si deseas sobrescribir defaults): `VITE_DISCORD_REDIRECT_URI`, `VITE_ADMIN_UIDS`, `VITE_FIREBASE_FUNCTIONS_URL`

---

## 3. Despliegue en GitHub Pages

El workflow `.github/workflows/static.yml` compila automáticamente el proyecto en cada push a `main`:
- Instala PNPM 12 y Node.js 22
- Ejecuta `pnpm install --frozen-lockfile`
- Compila con `VITE_BASE_PATH=/dtowin-tournaments/`
- Genera `dist/404.html` copiando `dist/index.html` para soportar recargas en rutas SPA
- Publica `dist/` en GitHub Pages

---

## 4. Despliegue en Firebase Hosting, Cloud Functions y Firestore

### Despliegue web (Firebase Hosting)

El archivo `firebase.json` está configurado con `public: "dist"`, `cleanUrls: true` y rewrites SPA (`** -> /index.html`):

```bash
pnpm build
npx -y firebase-tools@latest deploy --only hosting
```

URL de producción: `https://dtowin-tournament.web.app`

### Despliegue de Cloud Functions y Firestore

```bash
# Instalar dependencias de Cloud Functions con PNPM
cd functions
pnpm install

# Volver a la raíz y desplegar functions / reglas / índices
cd ..
npx -y firebase-tools@latest deploy --only functions
npx -y firebase-tools@latest deploy --only firestore:rules,firestore:indexes
```
