import { ensureCandidate, getApplications } from "@/lib/db/repository";
import { PendingClient } from "@/components/PendingClient";

export const dynamic = "force-dynamic";

export default function PendingPage() {
  ensureCandidate();
  const items = getApplications("pending_approval");
  return <PendingClient initialItems={items} />;
}
