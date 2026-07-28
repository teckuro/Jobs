import { NextResponse } from "next/server";
import { runHuntCycle } from "@/lib/agent/orchestrator";
import { ensureCandidate } from "@/lib/db/repository";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function POST() {
  ensureCandidate();
  const result = await runHuntCycle();
  return NextResponse.json(result);
}

export async function GET() {
  ensureCandidate();
  const result = await runHuntCycle();
  return NextResponse.json(result);
}
