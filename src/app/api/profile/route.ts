import { NextRequest, NextResponse } from "next/server";
import { ensureCandidate, updateCandidate } from "@/lib/db/repository";
import { isSupabaseConfigured } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase no configurado", setupRequired: true },
      { status: 503 },
    );
  }
  try {
    return NextResponse.json(await ensureCandidate());
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : String(error) },
      { status: 500 },
    );
  }
}

export async function PUT(req: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase no configurado" },
      { status: 503 },
    );
  }
  try {
    const body = await req.json();
    const patch: Record<string, unknown> = { ...body };
    for (const key of [
      "languages",
      "skills",
      "target_technologies",
      "target_companies",
      "keywords",
    ]) {
      if (Array.isArray(body[key])) patch[key] = JSON.stringify(body[key]);
    }
    if (typeof body.leadership === "boolean") {
      patch.leadership = body.leadership ? 1 : 0;
    }
    const updated = await updateCandidate(patch);
    return NextResponse.json(updated);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : String(error) },
      { status: 500 },
    );
  }
}
