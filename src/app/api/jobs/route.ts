import { NextRequest, NextResponse } from "next/server";
import { getJobs, getJob, ensureCandidate } from "@/lib/db/repository";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  ensureCandidate();
  const sp = req.nextUrl.searchParams;
  const id = sp.get("id");
  if (id) {
    const job = getJob(Number(id));
    if (!job) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json(job);
  }
  const jobs = getJobs({
    decision: sp.get("decision") || undefined,
    status: sp.get("status") || undefined,
    minScore: sp.get("minScore") ? Number(sp.get("minScore")) : undefined,
    limit: sp.get("limit") ? Number(sp.get("limit")) : 100,
  });
  return NextResponse.json(jobs);
}
