import { ensureCandidate, getJobs } from "@/lib/db/repository";
import { JobsClient } from "@/components/JobsClient";

export const dynamic = "force-dynamic";

export default function JobsPage() {
  ensureCandidate();
  const jobs = getJobs({ limit: 200 });
  return <JobsClient initialJobs={jobs} />;
}
