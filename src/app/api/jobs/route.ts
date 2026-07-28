import { NextRequest, NextResponse } from "next/server";
import { getJobs, getJob, ensureCandidate } from "@/lib/db/repository";
import { isSupabaseConfigured } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json([]);
  }
  try {
    await ensureCandidate();
    const sp = req.nextUrl.searchParams;
    const id = sp.get("id");
    if (id) {
      const job = await getJob(Number(id));
      if (!job) return NextResponse.json({ error: "Not found" }, { status: 404 });
      return NextResponse.json(job);
    }
    const jobs = await getJobs({
      decision: sp.get("decision") || undefined,
      status: sp.get("status") || undefined,
      minScore: sp.get("minScore") ? Number(sp.get("minScore")) : undefined,
      limit: sp.get("limit") ? Number(sp.get("limit")) : 100,
    });
    return NextResponse.json(jobs);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : String(error) },
      { status: 500 },
    );
  }
}
