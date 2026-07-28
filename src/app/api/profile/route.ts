import { NextRequest, NextResponse } from "next/server";
import { ensureCandidate, updateCandidate } from "@/lib/db/repository";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(ensureCandidate());
}

export async function PUT(req: NextRequest) {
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
  const updated = updateCandidate(patch);
  return NextResponse.json(updated);
}
