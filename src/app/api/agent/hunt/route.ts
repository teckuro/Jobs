import { NextResponse } from "next/server";
import { isHuntingEnabled, isSupabaseConfigured } from "@/lib/supabase/admin";
import { logAgent } from "@/lib/db/repository";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      {
        ok: false,
        disabled: true,
        reason: "supabase_not_configured",
        message:
          "Supabase no está configurado. Agrega NEXT_PUBLIC_SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY en Vercel.",
      },
      { status: 503 },
    );
  }

  if (!isHuntingEnabled()) {
    await logAgent("hunt_blocked", { reason: "hunting_disabled" });
    return NextResponse.json({
      ok: false,
      disabled: true,
      reason: "hunting_disabled",
      message:
        "Búsqueda de empleos desactivada (HUNTING_ENABLED≠true). El sistema está en modo setup productivo.",
      jobsFound: 0,
      jobsNew: 0,
      autoApplied: 0,
      pending: 0,
      discarded: 0,
    });
  }

  // Hunting stays off until explicitly enabled after production validation.
  return NextResponse.json(
    {
      ok: false,
      disabled: true,
      reason: "hunting_not_wired",
      message: "Hunting runtime se habilitará en una siguiente iteración.",
    },
    { status: 501 },
  );
}

export async function GET() {
  return POST();
}
