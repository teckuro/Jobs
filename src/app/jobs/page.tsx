import { ensureCandidate, getJobs } from "@/lib/db/repository";
import { isSupabaseConfigured } from "@/lib/supabase/admin";
import { JobsClient } from "@/components/JobsClient";
import type { JobRow } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function JobsPage() {
  let jobs: JobRow[] = [];
  if (isSupabaseConfigured()) {
    try {
      await ensureCandidate();
      jobs = await getJobs({ limit: 200 });
    } catch {
      jobs = [];
    }
  }
  return <JobsClient initialJobs={jobs} />;
}
