import { ensureCandidate, getApplications } from "@/lib/db/repository";
import { isSupabaseConfigured } from "@/lib/supabase/admin";
import { PendingClient } from "@/components/PendingClient";

export const dynamic = "force-dynamic";

export default async function PendingPage() {
  let items: Awaited<ReturnType<typeof getApplications>> = [];
  if (isSupabaseConfigured()) {
    try {
      await ensureCandidate();
      items = await getApplications("pending_approval");
    } catch {
      items = [];
    }
  }
  return <PendingClient initialItems={items} />;
}
