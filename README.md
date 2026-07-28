# HuntOS

Sistema autónomo de job hunting (Full Stack / Chile) sobre **Next.js + Supabase + Vercel**.

## Estado actual

- Infra productiva: Supabase (Postgres) + Vercel
- **Búsqueda de empleos DESACTIVADA** (`HUNTING_ENABLED=false`)
- Dashboard en modo setup / monitoreo

## Setup productivo

### 1. Supabase

1. Crea/abre un proyecto en [Supabase](https://supabase.com/dashboard)
2. SQL Editor → pega y ejecuta:
   `supabase/migrations/20260728220000_huntos_schema.sql`
3. Copia URL y keys (Settings → API)

### 2. Variables en Vercel

| Variable | Valor |
|----------|--------|
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon / publishable |
| `SUPABASE_SERVICE_ROLE_KEY` | service_role (solo server) |
| `HUNTING_ENABLED` | `false` |

### 3. Deploy

Conecta este repo a un proyecto Vercel (nuevo, p. ej. `huntos` / `jobs`) y despliega.

```bash
npm install
npm run build
npm run dev
```

Health: `GET /api/health`

## Scripts

| Script | Descripción |
|--------|-------------|
| `npm run dev` | Local |
| `npm run build` | Build |
| `npm run hunt` | Bloqueado mientras hunting esté off |

## Nota sobre “se queda pegado”

No usar `vercel login` / OAuth interactivo en agentes cloud: espera un navegador que no existe. Preferir Vercel MCP o Git → Vercel. Autenticar Supabase MCP en Cursor Desktop si hace falta operar la DB desde el agente.
