# Tribilines 2026

Votación anual del grupo **Tribilines** — publicada en `tribilines.bertium.net`.

Login: número de teléfono + **código OTP de 6 dígitos por WhatsApp** (Evolution API, instancia `tribilines`).

## Stack

- Next.js 16 (App Router) + TypeScript
- SQLite (`better-sqlite3`), archivo en `TRIBILINES_DATA_DIR/tribilines.db`
- CSS propio en `app/globals.css` (sin framework de UI)
- `pnpm` (lockfile en `pnpm-lock.yaml`)

## Correr en desarrollo

```bash
pnpm install
cp .env.example .env.local
# editar .env.local: SESSION_SECRET, ADMIN_PASSWORD, COOKIE_SECURE=false, TRIBILINES_DATA_DIR=./data
pnpm dev          # http://localhost:5175
```

Usar `localhost` (no `127.0.0.1`) para que Next dev no bloquee el HMR.

## Tests

```bash
pnpm test         # vitest: teléfonos, validación de boleta, conteo, tokens
pnpm exec tsc --noEmit
pnpm build
```

## Datos (privados, fuera de git)

`data/` está en `.gitignore`. Contiene:

- `seed.json`: 18 integrantes (id, nombre, teléfono, avatar) y 10 categorías
- `avatars/`: fotos de perfil descargadas de WhatsApp
- `group.jpg`: foto del grupo (se sirve solo a usuarios logueados)
- `tribilines.db`: base SQLite (se crea sola al primer arranque)

Para el deploy se copian solo `seed.json`, `avatars/` y `group.jpg`. Nunca se sube la DB local.

## Deploy (server1)

- Código en `/opt/tribilines`
- Datos en `/opt/tribilines/data` (montado en `/data` del contenedor)
- `.env` del servidor con `SESSION_SECRET`, `ADMIN_PASSWORD`, `COOKIE_SECURE=true`, `TRIBILINES_DATA_DIR=/data`, `EVOLUTION_URL=http://evolution-api:8080`, `EVOLUTION_API_KEY`, `EVOLUTION_INSTANCE=tribilines`
- La app se conecta a la red externa `bertium-ai-bots_bertium_net` para hablar con Evolution.
- `docker compose up -d --build`; la app escucha en `127.0.0.1:8130`
- Túnel Cloudflare propio: `cloudflared-tribilines.service` (`/etc/cloudflared/tribilines.yml`) → `tribilines.bertium.net`

## Rutas

- `/` landing + login por teléfono + OTP por WhatsApp
- `/votar` boleta (10 categorías)
- `/admin` panel protegido con `ADMIN_PASSWORD`
- `/entrega` modo presentación para la juntada (sin contraseña; las acciones de admin solo aparecen con sesión de admin)
- `/resultados` acta pública solo si se revelaron resultados

## Reglas de negocio

- Login por número contra lista de 18 + OTP de 6 dígitos por WhatsApp (vence a los 5 min, máx. 5 intentos, reenvío cada 20 s). Un voto por teléfono.
- Voto secreto: el admin ve quién votó, pero no a quién.
- 1 voto por categoría, sin autovoto; editable mientras `voting_status = open`.
- Solo se revelan resultados cuando el admin cierra la votación y aprieta “Revelar”.

## No tocar / cuidar

- `data/`: contiene teléfonos y fotos; jamás commitear ni exponer sin auth.
- Cookies: `tb_member` y `tb_admin` firmadas con `SESSION_SECRET`; no cambiar el formato sin migrar sesiones.
- Una copia de seguridad de la DB es un archivo: `sqlite3 .backup` o copiar `tribilines.db` con la app detenida.
