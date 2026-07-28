import { NextResponse } from "next/server";
import { getDashboardStats, ensureCandidate } from "@/lib/db/repository";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  ensureCandidate();
  return NextResponse.json(getDashboardStats());
}
