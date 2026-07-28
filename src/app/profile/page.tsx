import { ensureCandidate } from "@/lib/db/repository";
import { ProfileClient } from "@/components/ProfileClient";

export const dynamic = "force-dynamic";

export default function ProfilePage() {
  const profile = ensureCandidate();
  return <ProfileClient initialProfile={profile} />;
}
