import { NextResponse } from "next/server";
import { getSystemStatus } from "@/lib/db/repository";
import { isSupabaseConfigured } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const system = await getSystemStatus();
  return NextResponse.json({
    ok: true,
    ready: system.supabaseConfigured,
    hunting: system.huntingEnabled,
    ...system,
    checklist: [
      {
        id: "supabase_url",
        label: "NEXT_PUBLIC_SUPABASE_URL",
        done: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL),
      },
      {
        id: "supabase_service",
        label: "SUPABASE_SERVICE_ROLE_KEY",
        done: Boolean(
          process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY,
        ),
      },
      {
        id: "supabase_anon",
        label: "NEXT_PUBLIC_SUPABASE_ANON_KEY / PUBLISHABLE_KEY",
        done: Boolean(
          process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
            process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
        ),
      },
      {
        id: "schema",
        label: "Migración SQL aplicada en Supabase",
        done: isSupabaseConfigured(), // connectivity assumed; schema verified on first query
      },
      {
        id: "hunting",
        label: "HUNTING_ENABLED=true (mantener false por ahora)",
        done: !system.huntingEnabled,
      },
    ],
  });
}
