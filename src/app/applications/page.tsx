import { ensureCandidate, getApplications } from "@/lib/db/repository";
import { isSupabaseConfigured } from "@/lib/supabase/admin";
import { ApplicationsClient } from "@/components/ApplicationsClient";

export const dynamic = "force-dynamic";

export default async function ApplicationsPage() {
  let apps: Awaited<ReturnType<typeof getApplications>> = [];
  if (isSupabaseConfigured()) {
    try {
      await ensureCandidate();
      apps = await getApplications();
    } catch {
      apps = [];
    }
  }
  return <ApplicationsClient initialApps={apps} />;
}
