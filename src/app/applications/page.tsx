import { ensureCandidate, getApplications } from "@/lib/db/repository";
import { ApplicationsClient } from "@/components/ApplicationsClient";

export const dynamic = "force-dynamic";

export default function ApplicationsPage() {
  ensureCandidate();
  const apps = getApplications();
  return <ApplicationsClient initialApps={apps} />;
}
