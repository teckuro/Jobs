# HuntOS — Autonomous AI Job Hunter

Sistema autónomo de búsqueda laboral para perfiles tech (Full Stack / Angular / TypeScript / Laravel / Supabase).

## Qué hace

1. **Busca** en RemoteOK, Remotive, Jobicy, Arbeitnow, Himalayas + empresas objetivo + fuentes Chile/LATAM.
2. **Deduplica** por fingerprint (empresa + título + ubicación).
3. **Puntúa** 0–100: técnico, salarial, seniority, idioma, remoto, estabilidad, crecimiento, cultural, frescura, empresa objetivo.
4. **Decide**
   - `> 90` → auto-aplica (CV ATS + carta únicos)
   - `75–90` → cola de aprobación
   - `< 75` → descarta
5. **Investiga** empresa (producto, stack, cultura, funding, Glassdoor cache).
6. **Aprende** de rechazos y actualiza keywords/estrategia.
7. **Dashboard** con métricas, alertas y pipeline.

Se detiene la búsqueda activa solo cuando hay una oferta en estado `accepted`.

## Stack

- Next.js (App Router) + TypeScript + Tailwind
- SQLite (`better-sqlite3`) en `data/huntos.db`
- Fuentes HTTP públicas + catálogo de empresas objetivo

## Setup

```bash
npm install
npm run hunt      # primer ciclo vía CLI
npm run dev      # dashboard en http://localhost:3000
```

En el dashboard: **Ejecutar ciclo de búsqueda**.

## Scripts

| Script | Descripción |
|--------|-------------|
| `npm run dev` | UI + API |
| `npm run hunt` | Un ciclo autónomo |
| `npm run build` | Build producción |
| `npm run start` | Servidor producción |

## Perfil

Edita en `/profile` o ajusta defaults en `src/lib/config.ts`.

## API

- `POST /api/agent/hunt` — ciclo de búsqueda
- `GET /api/dashboard` — métricas
- `GET /api/jobs` — vacantes
- `GET/POST /api/applications` — pipeline / aprobar / rechazar / aceptar oferta
- `GET/PUT /api/profile` — candidato

## Notas

- Las “auto-aplicaciones” generan CV + carta y marcan estado `applied`; el envío real al ATS externo requiere abrir la URL o integrar APIs por fuente.
- LinkedIn/Indeed/Glassdoor no exponen APIs abiertas: se modelan vía fuentes públicas equivalentes + empresas objetivo.
- Programa `npm run hunt` en cron diario para búsqueda continua.
