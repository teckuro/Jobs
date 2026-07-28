import { ensureCandidate, getDashboardStats } from "@/lib/db/repository";
import { DashboardClient } from "@/components/DashboardClient";

export const dynamic = "force-dynamic";

export default function HomePage() {
  ensureCandidate();
  const stats = getDashboardStats();
  return <DashboardClient initialStats={stats} />;
}
