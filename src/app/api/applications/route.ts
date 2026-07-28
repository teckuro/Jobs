import { NextRequest, NextResponse } from "next/server";
import {
  getApplications,
  ensureCandidate,
} from "@/lib/db/repository";
import {
  approveAndApply,
  rejectPending,
  markRejected,
} from "@/lib/agent/orchestrator";
import { getDb } from "@/lib/db/client";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  ensureCandidate();
  const status = req.nextUrl.searchParams.get("status") || undefined;
  return NextResponse.json(getApplications(status));
}

export async function POST(req: NextRequest) {
  ensureCandidate();
  const body = await req.json();
  const action = body.action as string;

  if (action === "approve") {
    const job = approveAndApply(Number(body.jobId));
    return NextResponse.json({ ok: true, job });
  }
  if (action === "reject_pending") {
    rejectPending(Number(body.jobId), body.reason || "Descartado");
    return NextResponse.json({ ok: true });
  }
  if (action === "mark_rejected") {
    const result = markRejected(Number(body.applicationId), body.reason || "Rechazado");
    return NextResponse.json({ ok: true, learning: result });
  }
  if (action === "update_status") {
    getDb()
      .prepare(
        `UPDATE applications SET status = ?, stage = COALESCE(?, stage),
         observations = COALESCE(?, observations), last_interaction = datetime('now'),
         updated_at = datetime('now') WHERE id = ?`,
      )
      .run(body.status, body.stage || null, body.observations || null, body.applicationId);
    return NextResponse.json({ ok: true });
  }
  if (action === "accept_offer") {
    getDb()
      .prepare(
        `UPDATE applications SET status = 'accepted', stage = 'hired',
         offer_salary = ?, offer_details = ?, last_interaction = datetime('now'),
         updated_at = datetime('now') WHERE id = ?`,
      )
      .run(body.offerSalary || null, body.offerDetails || null, body.applicationId);
    return NextResponse.json({ ok: true, missionComplete: true });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
