/**
 * Hunt orchestrator — intentionally dormant while HUNTING_ENABLED is false.
 */
export async function runHuntCycle() {
  return {
    runId: 0,
    jobsFound: 0,
    jobsNew: 0,
    jobsUpdated: 0,
    autoApplied: 0,
    pending: 0,
    discarded: 0,
    errors: [] as { source: string; error: string }[],
    topNew: [] as {
      id: number;
      title: string;
      company: string;
      score: number;
      decision: string;
    }[],
    acceptedOfferExists: false,
    disabled: true,
    reason: "hunting_dormant",
  };
}

export function approveAndApply(jobId: number) {
  void jobId;
  throw new Error("Hunting desactivado — approveAndApply no disponible");
}

export function rejectPending(jobId: number, reason?: string) {
  void jobId;
  void reason;
  throw new Error("Hunting desactivado — rejectPending no disponible");
}

export function markRejected(applicationId: number, reason: string) {
  void applicationId;
  void reason;
  throw new Error("Hunting desactivado — markRejected no disponible");
}
