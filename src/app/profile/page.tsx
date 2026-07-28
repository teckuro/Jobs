import { ensureCandidate } from "@/lib/db/repository";
import { isSupabaseConfigured } from "@/lib/supabase/admin";
import { ProfileClient } from "@/components/ProfileClient";
import { CANDIDATE_DEFAULT } from "@/lib/config";
import type { Candidate } from "@/lib/types";

export const dynamic = "force-dynamic";

function localProfile(): Candidate {
  return {
    id: 1,
    full_name: CANDIDATE_DEFAULT.full_name,
    email: CANDIDATE_DEFAULT.email,
    location: CANDIDATE_DEFAULT.location,
    languages: JSON.stringify(CANDIDATE_DEFAULT.languages),
    years_experience: CANDIDATE_DEFAULT.years_experience,
    summary: CANDIDATE_DEFAULT.summary,
    skills: JSON.stringify(CANDIDATE_DEFAULT.skills),
    leadership: 1,
    preferred_remote: CANDIDATE_DEFAULT.preferred_remote,
    min_salary_usd: CANDIDATE_DEFAULT.min_salary_usd,
    target_technologies: JSON.stringify(CANDIDATE_DEFAULT.target_technologies),
    target_companies: JSON.stringify(CANDIDATE_DEFAULT.target_companies),
    cv_base: CANDIDATE_DEFAULT.cv_base,
    keywords: JSON.stringify(CANDIDATE_DEFAULT.keywords),
    strategy_notes: "Supabase pendiente — perfil local de solo lectura hasta conectar DB.",
  };
}

export default async function ProfilePage() {
  if (!isSupabaseConfigured()) {
    return <ProfileClient initialProfile={localProfile()} readOnly />;
  }

  let profile: Candidate | null = null;
  let errorMsg: string | null = null;
  try {
    profile = await ensureCandidate();
  } catch (error) {
    errorMsg = error instanceof Error ? error.message : String(error);
  }

  if (errorMsg || !profile) {
    return (
      <div className="panel rounded-2xl p-6 text-[var(--bad)]">
        Error cargando perfil: {errorMsg || "sin datos"}
      </div>
    );
  }

  return <ProfileClient initialProfile={profile} />;
}
