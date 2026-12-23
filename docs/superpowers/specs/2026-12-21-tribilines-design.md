# Tribilines 2026 — sitio de votación

Fecha: 2026-12-21
Evento: sábado 26 de diciembre de 2026
Dominio: `tribilines.bertium.net`

## Objetivo

Micrositio privado para que los integrantes del grupo de WhatsApp **“Tribilines”** voten los premios anuales desde el celular, y para revelar a los ganadores en la juntada del 26/12.

Éxito = los 17 integrantes votan sin fricción, nadie ve los resultados antes de la entrega, y la entrega se puede proyectar en la juntada.

## Alcance v1

- Login con número de teléfono + código OTP de 6 dígitos enviado por WhatsApp (Evolution API).
- Boleta con 13 categorías. Un voto por categoría; no se puede votar a sí mismo.
- Voto secreto. El admin no ve boletas individuales; solo participación y totales.
- Edición de la boleta mientras la votación esté abierta.
- Admin: abrir/cerrar votación, ver quién votó, revelar resultados, editar nombres para corregir apodos.
- **Modo entrega**: pantalla completa para proyectar, revelando las categorías de a una.
- Acta de ganadores compartible una vez revelado.

## Fuera de alcance v1

- Registro público, SMS, pagos, fotos subidas por usuarios, chat, multi-evento.
- Mostrar teléfonos o fotos a usuarios no logueados. El sitio es `noindex`.
- Edición de categorías desde el admin (quedan en el seed).

## Integrantes (extraídos de WhatsApp)

Grupo: `Tribilines` (`120363151210384217@g.us`), 17 participantes.
Se cargan en `data/seed.json` (privado, fuera de git) con id, nombre visible, teléfono, avatar local.

Nombres extraídos (se pueden corregir en el admin):

1. Balu
2. Benjita
3. Chopito
4. Cornelli
5. Dj
6. Esponjita
7. Facu Singh
8. Fran Trouve
9. Feto
10. Zeta
11. Matias bertero
12. Maxi Ruiz Garza
13. Panchito
14. Papalardo
15. Papuchi
16. Seba Caceres
17. Sgo Ledesma

Fotos: 16 integrantes tienen foto de perfil (descargadas). Zeta y Sgo Ledesma no tienen: se muestran iniciales con color. Foto del grupo descargada, se usa solo dentro del sitio logueado. El número de teléfono nunca se devuelve al cliente ni se muestra en la UI.

## Categorías (13)

1. **Tribi de Oro** — el premio mayor, con título de oro.
2. **Nefasto del año** — el desastre del año, con cariño.
3. **Crack del año** — el que la rompió.
4. **El fantasma** — el que aparece cada tanto y desaparece.
5. **El que nunca falta** — siempre está.
6. **La frase del año** — la frase que más se repitió.
7. **Sorpresa del año** — lo que nadie se esperaba.
8. **La peor idea del año** — la idea que salió mal.
9. **El que paga la ronda** — el generoso del grupo.
10. **El más suertudo** — al que todo le sale bien.
11. **Dormilón del año** — el que siempre está durmiendo.
12. **Mandao del año** — al que mandan a hacer todo.
13. **Vago del año** — el maestro de la vagancia.

Cada categoría tiene una bajada corta y opcional (se muestra en la boleta y en la entrega).

## Flujo

1. **Landing (`/`)**: marquesina “Los Tribilines 2026”, fecha, estado (votación abierta / cerrada) y formulario de teléfono. Si ya hay sesión, va a `/votar`.
2. **Login OTP**: normalizar el número argentino (aceptar `385…`, `0385…`, `+54 9 385…`), buscar en integrantes, enviar un código de 6 dígitos por WhatsApp (Evolution) con vencimiento 5 min y máximo 5 intentos, y pedir el código en pantalla. Al validarlo, crear cookie firmada httpOnly. Si el número no está: “Ese número no está en la lista”.
3. **Boleta (`/votar`)**: una categoría por paso (1/10) con grilla de los otros 16 integrantes (avatar + nombre; iniciales si no hay foto). Selección y “Siguiente”. Al final, repaso de la boleta y “Enviar voto”. Si ya votó y la votación sigue abierta, puede revisar/editar.
4. **Confirmación**: comprobante con sello (“Voto emitido”) y aviso de que puede editar hasta el cierre.
5. **Admin (`/admin`)**: login con contraseña. Muestra estado, participación (x/17, nombres de quienes faltan), botones Abrir / Cerrar / Revelar / Ocultar, edición de nombres, y acceso a Modo entrega. No muestra a quién votó cada uno.
6. **Modo entrega (`/entrega`)**: full screen para TV/proyector. Recorre las 10 categorías; click/espacio abre el sobre y muestra ganador(es) con foto, nombre y votos. Al final, acta con todos los ganadores.
7. **Resultados (`/resultados`)**: visible solo si se revelaron. Lista de ganadores y conteos; `noindex`.

## Reglas

- Un voto por integrante por categoría (upsert mientras esté abierta).
- No autovoto (validado en servidor).
- Elección obligatoria en las 10 categorías para enviar.
- Empate en el primer puesto: se muestran todos los empatados como ganadores; el admin puede definirlo a mano en la juntada.
- Al cerrar la votación no se aceptan cambios.
- El login exige un OTP que llega al WhatsApp del propio integrante; no se puede votar con solo saber el número. Reenvío cada 20 s y máx. 5 códigos cada 10 min.

## Arquitectura

- **Next.js (App Router) + TypeScript + CSS propio** (sin framework de UI) + **SQLite** (`better-sqlite3`). Un solo contenedor Docker en `server1`.
- Datos persistentes en `/data` (volumen): `tribilines.db`, `avatars/`, `group.jpg`, `seed.json`. `seed.json` y las fotos son privados (no van a git).
- Envío de OTP: `EVOLUTION_URL=http://evolution-api:8080` (red externa `bertium-ai-bots_bertium_net`), `EVOLUTION_API_KEY`, `EVOLUTION_INSTANCE=tribilines`.
- Puerto interno 3000; bind `127.0.0.1:8130`; ruta Cloudflare Tunnel `tribilines.bertium.net → http://127.0.0.1:8130`.
- Cookies firmadas HMAC (secreto `SESSION_SECRET`), httpOnly, secure, sameSite=lax. Cookie de miembro y cookie de admin separadas.
- `ADMIN_PASSWORD` en `.env` del server.
- `noindex, nofollow` en todas las rutas + `robots.txt` con `Disallow: /`.

### Modelo de datos

- `members(id, name, phone_digits, phone10, avatar, is_admin)`
- `categories(id, position, name, hint)`
- `votes(member_id, category_id, voted_for_member_id, updated_at)` — PK `(member_id, category_id)`
- `otp_codes(id, member_id, code_hash, expires_at, attempts, created_at)`
- `settings(key, value)`: `voting_status` (`open`/`closed`), `results_revealed` (`0`/`1`), `edition` (`2026`)

### API

- `POST /api/auth/request-code` `{ phone }` → envía OTP por WhatsApp.
- `POST /api/auth/verify` `{ phone, code }` → valida OTP y crea sesión miembro.
- `GET /api/ballot` → categorías + integrantes (sin teléfonos) + boleta propia.
- `PUT /api/ballot` → boleta completa; valida abierta, no autovoto, 10 categorías.
- `GET /api/avatar/[id]` → imagen; requiere sesión de miembro o admin.
- `POST /api/admin/login`, `GET /api/admin/state`, `POST /api/admin/state` (`open|close|reveal|hide`), `PATCH /api/admin/members/[id]` (nombre).
- `GET /api/results` → solo si `results_revealed` o admin.

### Tests

Vitest o `node:test` para lógica pura: normalización de teléfonos, validación de boleta (autovoto, categorías faltantes), conteo y empates, acceso a resultados según estado. E2E manual con Playwright antes del 26.

## Diseño — “gala de club”

- Mundo propio, distinto de Bertium: terciopelo verde botella / borgoña, dorado viejo, papel crema; trofeo dibujado como elemento central; marquesina con bombillas; diplomas, sellos y sobres.
- Tipografía: display de marquesina/slab + texto legible; sin gradientes violeta ni blur balls.
- Landing: trofeo + título “Los Tribilines 2026”, fecha y acceso por teléfono.
- Boleta: avatares en grilla, selección clara, progreso; sin fricción mobile-first.
- Entrega: sobres que se abren, ganador con foto grande, conteo y confeti; respeta `prefers-reduced-motion`.
- Accesibilidad: contraste AA, foco visible, targets ≥44px, teclado en admin/entrega.

## Fechas

- 21/12: extracción (hecho) y aprobación de spec.
- 22/12: implementación + tests.
- 23/12: deploy, prueba de login/voto y carga final.
- 24–25/12: votación abierta.
- 26/12: cierre y Modo entrega en la juntada.

## Pendientes / a confirmar

- Confirmar si son 17 o falta un 18.º integrante en el grupo.
- Corregir nombres si hace falta (se puede en admin).
- Definir horario de cierre del 26/12 (se cierra a mano desde el admin).
- Desvincular la instancia de WhatsApp `tribilines` de Evolution cuando terminemos la extracción.
