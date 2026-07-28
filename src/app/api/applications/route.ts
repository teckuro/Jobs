import { NextRequest, NextResponse } from "next/server";
import { getApplications, ensureCandidate } from "@/lib/db/repository";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!isSupabaseConfigured()) return NextResponse.json([]);
  try {
    await ensureCandidate();
    const status = req.nextUrl.searchParams.get("status") || undefined;
    return NextResponse.json(await getApplications(status));
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : String(error) },
      { status: 500 },
    );
  }
}

export async function POST(req: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase no configurado" },
      { status: 503 },
    );
  }

  try {
    await ensureCandidate();
    const body = await req.json();
    const action = body.action as string;
    const db = getSupabaseAdmin();

    if (action === "update_status") {
      const { error } = await db
        .from("applications")
        .update({
          status: body.status,
          stage: body.stage || body.status,
          observations: body.observations || undefined,
          last_interaction: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq("id", body.applicationId);
      if (error) throw error;
      return NextResponse.json({ ok: true });
    }

    if (action === "accept_offer") {
      const { error } = await db
        .from("applications")
        .update({
          status: "accepted",
          stage: "hired",
          offer_salary: body.offerSalary || null,
          offer_details: body.offerDetails || null,
          last_interaction: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq("id", body.applicationId);
      if (error) throw error;
      return NextResponse.json({ ok: true, missionComplete: true });
    }

    if (action === "mark_rejected") {
      const reason = body.reason || "Rechazado";
      const { error } = await db
        .from("applications")
        .update({
          status: "rejected",
          rejection_reason: reason,
          stage: "closed",
          last_interaction: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq("id", body.applicationId);
      if (error) throw error;

      await db.from("learning_insights").insert({
        application_id: body.applicationId,
        cause: reason,
        action_taken: "Registrar rechazo — hunting aún desactivado",
        keyword_changes: [],
        ranking_changes: {},
      });

      return NextResponse.json({
        ok: true,
        learning: {
          cause: reason,
          action: {
            action: "Registrar rechazo — hunting aún desactivado",
            keywords: [],
            ranking: {},
          },
        },
      });
    }

    if (action === "approve" || action === "reject_pending") {
      return NextResponse.json(
        {
          ok: false,
          disabled: true,
          message:
            "Aplicaciones automáticas desactivadas mientras hunting está off. Completa setup productivo primero.",
        },
        { status: 503 },
      );
    }

    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : String(error) },
      { status: 500 },
    );
  }
}
