# Los Tribilines 2026

Sitio de votación para la gala anual del grupo **Tribilines**.
18 integrantes · 10 categorías · voto secreto con login por teléfono + OTP por WhatsApp · modo entrega para proyectar.

Hecho con Next.js 16, TypeScript, SQLite y CSS propio. Deploy en `https://tribilines.bertium.net`.

## Desarrollo

```bash
pnpm install
cp .env.example .env.local   # completar SESSION_SECRET, ADMIN_PASSWORD, COOKIE_SECURE=false, TRIBILINES_DATA_DIR=./data
pnpm dev                      # http://localhost:5175
```

## Tests

```bash
pnpm test
pnpm exec tsc --noEmit
pnpm build
```

Más detalle de operación y reglas en [CLAUDE.md](./CLAUDE.md) y en la [spec](./docs/superpowers/specs/2026-12-21-tribilines-design.md).
