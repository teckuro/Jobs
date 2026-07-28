import { CANDIDATE_DEFAULT } from "../config";
import type {
  ApplicationRow,
  Candidate,
  DashboardStats,
  JobRow,
} from "../types";
import { getSupabaseAdmin, isHuntingEnabled, isSupabaseConfigured } from "../supabase/admin";

function asJsonArray(value: unknown): string {
  if (typeof value === "string") return value;
  return JSON.stringify(value ?? []);
}

function asJsonObject(value: unknown): string {
  if (typeof value === "string") return value;
  return JSON.stringify(value ?? {});
}

function mapCandidate(row: Record<string, unknown>): Candidate {
  return {
    id: Number(row.id),
    full_name: String(row.full_name),
    email: (row.email as string) || null,
    location: String(row.location || "Chile"),
    languages: asJsonArray(row.languages),
    years_experience: Number(row.years_experience || 5),
    summary: (row.summary as string) || null,
    skills: asJsonArray(row.skills),
    leadership: row.leadership ? 1 : 0,
    preferred_remote: String(row.preferred_remote || "remote"),
    min_salary_usd: Number(row.min_salary_usd || 60000),
    target_technologies: asJsonArray(row.target_technologies),
    target_companies: asJsonArray(row.target_companies),
    cv_base: (row.cv_base as string) || null,
    keywords: asJsonArray(row.keywords),
    strategy_notes: String(row.strategy_notes || ""),
  };
}

function mapJob(row: Record<string, unknown>): JobRow {
  return {
    id: Number(row.id),
    external_id: String(row.external_id),
    source: String(row.source),
    title: String(row.title),
    company_name: String(row.company_name),
    company_id: row.company_id == null ? null : Number(row.company_id),
    url: String(row.url),
    description: (row.description as string) || null,
    location: (row.location as string) || null,
    remote_type: (row.remote_type as string) || null,
    salary_min: row.salary_min == null ? null : Number(row.salary_min),
    salary_max: row.salary_max == null ? null : Number(row.salary_max),
    salary_currency: (row.salary_currency as string) || "USD",
    salary_raw: (row.salary_raw as string) || null,
    technologies: asJsonArray(row.technologies),
    seniority: (row.seniority as string) || null,
    published_at: (row.published_at as string) || null,
    fingerprint: String(row.fingerprint),
    score: row.score == null ? null : Number(row.score),
    score_breakdown: asJsonObject(row.score_breakdown),
    decision: (row.decision as string) || null,
    status: String(row.status),
    salary_changed: row.salary_changed ? 1 : 0,
    previous_salary_raw: (row.previous_salary_raw as string) || null,
    is_duplicate: row.is_duplicate ? 1 : 0,
    duplicate_of: row.duplicate_of == null ? null : Number(row.duplicate_of),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

function mapApplication(row: Record<string, unknown>): ApplicationRow & {
  job_title?: string;
  job_score?: number;
  job_url?: string;
} {
  const job = row.jobs as Record<string, unknown> | undefined;
  return {
    id: Number(row.id),
    job_id: Number(row.job_id),
    company_name: String(row.company_name),
    applied_at: (row.applied_at as string) || null,
    status: String(row.status),
    stage: (row.stage as string) || null,
    contact_name: (row.contact_name as string) || null,
    contact_email: (row.contact_email as string) || null,
    recruiter_linkedin: (row.recruiter_linkedin as string) || null,
    probability: Number(row.probability ?? 0.5),
    observations: String(row.observations || ""),
    last_interaction: (row.last_interaction as string) || null,
    cv_variant: (row.cv_variant as string) || null,
    cover_letter: (row.cover_letter as string) || null,
    rejection_reason: (row.rejection_reason as string) || null,
    offer_salary: row.offer_salary == null ? null : Number(row.offer_salary),
    offer_details: (row.offer_details as string) || null,
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
    job_title: job?.title ? String(job.title) : undefined,
    job_score: job?.score == null ? undefined : Number(job.score),
    job_url: job?.url ? String(job.url) : undefined,
  };
}

export async function ensureCandidate(): Promise<Candidate> {
  const db = getSupabaseAdmin();
  const { data: existing, error } = await db
    .from("candidate")
    .select("*")
    .eq("id", 1)
    .maybeSingle();
  if (error) throw error;
  if (existing) return mapCandidate(existing);

  const payload = {
    id: 1,
    full_name: CANDIDATE_DEFAULT.full_name,
    email: CANDIDATE_DEFAULT.email,
    location: CANDIDATE_DEFAULT.location,
    languages: CANDIDATE_DEFAULT.languages,
    years_experience: CANDIDATE_DEFAULT.years_experience,
    summary: CANDIDATE_DEFAULT.summary,
    skills: CANDIDATE_DEFAULT.skills,
    leadership: CANDIDATE_DEFAULT.leadership,
    preferred_remote: CANDIDATE_DEFAULT.preferred_remote,
    min_salary_usd: CANDIDATE_DEFAULT.min_salary_usd,
    target_technologies: CANDIDATE_DEFAULT.target_technologies,
    target_companies: CANDIDATE_DEFAULT.target_companies,
    cv_base: CANDIDATE_DEFAULT.cv_base,
    keywords: CANDIDATE_DEFAULT.keywords,
    strategy_notes: "",
  };

  const { data, error: insertError } = await db
    .from("candidate")
    .insert(payload)
    .select("*")
    .single();
  if (insertError) throw insertError;
  return mapCandidate(data);
}

export async function updateCandidate(patch: Partial<Candidate>): Promise<Candidate> {
  await ensureCandidate();
  const db = getSupabaseAdmin();
  const payload: Record<string, unknown> = { updated_at: new Date().toISOString() };

  const jsonFields = new Set([
    "languages",
    "skills",
    "target_technologies",
    "target_companies",
    "keywords",
  ]);

  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined || key === "id") continue;
    if (key === "leadership") {
      payload.leadership = Boolean(Number(value));
      continue;
    }
    if (jsonFields.has(key) && typeof value === "string") {
      try {
        payload[key] = JSON.parse(value);
      } catch {
        payload[key] = value;
      }
      continue;
    }
    payload[key] = value;
  }

  const { error } = await db.from("candidate").update(payload).eq("id", 1);
  if (error) throw error;
  return ensureCandidate();
}

export async function logAgent(
  action: string,
  details: unknown = {},
  level = "info",
) {
  if (!isSupabaseConfigured()) return;
  const db = getSupabaseAdmin();
  await db.from("agent_log").insert({ level, action, details });
}

export async function getJobs(opts?: {
  decision?: string;
  status?: string;
  minScore?: number;
  limit?: number;
}): Promise<JobRow[]> {
  const db = getSupabaseAdmin();
  let q = db
    .from("jobs")
    .select("*")
    .eq("is_duplicate", false)
    .order("score", { ascending: false })
    .limit(opts?.limit ?? 100);

  if (opts?.decision) q = q.eq("decision", opts.decision);
  if (opts?.status) q = q.eq("status", opts.status);
  if (opts?.minScore != null) q = q.gte("score", opts.minScore);

  const { data, error } = await q;
  if (error) throw error;
  return (data || []).map(mapJob);
}

export async function getJob(id: number): Promise<JobRow | undefined> {
  const db = getSupabaseAdmin();
  const { data, error } = await db.from("jobs").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data ? mapJob(data) : undefined;
}

export async function getApplications(status?: string) {
  const db = getSupabaseAdmin();
  let q = db
    .from("applications")
    .select("*, jobs(title, score, url)")
    .order("updated_at", { ascending: false });
  if (status) q = q.eq("status", status);
  const { data, error } = await q;
  if (error) throw error;
  return (data || []).map(mapApplication);
}

export async function getSystemStatus() {
  return {
    supabaseConfigured: isSupabaseConfigured(),
    huntingEnabled: isHuntingEnabled(),
    environment: process.env.VERCEL_ENV || process.env.NODE_ENV || "development",
  };
}

export async function getDashboardStats(): Promise<DashboardStats & {
  system: Awaited<ReturnType<typeof getSystemStatus>>;
}> {
  const system = await getSystemStatus();
  if (!system.supabaseConfigured) {
    return {
      jobsFound: 0,
      jobsApplied: 0,
      interviews: 0,
      rejections: 0,
      pending: 0,
      offers: 0,
      avgScore: 0,
      avgSalary: 0,
      responseRate: 0,
      topCompanies: [],
      topTechnologies: [],
      recentAlerts: [],
      lastSearch: null,
      acceptedOffer: false,
      system,
    };
  }

  await ensureCandidate();
  const db = getSupabaseAdmin();

  const [
    jobsRes,
    appsRes,
    alertsRes,
    searchRes,
    techRes,
  ] = await Promise.all([
    db.from("jobs").select("id, company_name, score, salary_min, salary_max, is_duplicate"),
    db.from("applications").select("status"),
    db
      .from("alerts")
      .select("id, type, title, message, created_at, read")
      .order("created_at", { ascending: false })
      .limit(12),
    db
      .from("search_runs")
      .select("id, started_at, finished_at, jobs_new, auto_applied, pending, status")
      .order("id", { ascending: false })
      .limit(1),
    db.from("jobs").select("technologies").eq("is_duplicate", false),
  ]);

  if (jobsRes.error) throw jobsRes.error;
  if (appsRes.error) throw appsRes.error;
  if (alertsRes.error) throw alertsRes.error;
  if (searchRes.error) throw searchRes.error;
  if (techRes.error) throw techRes.error;

  const jobs = (jobsRes.data || []).filter((j) => !j.is_duplicate);
  const apps = appsRes.data || [];

  const jobsFound = jobs.length;
  const jobsApplied = apps.filter((a) =>
    ["applied", "screening", "interview", "offer", "accepted", "rejected"].includes(a.status),
  ).length;
  const interviews = apps.filter((a) =>
    ["interview", "offer", "accepted"].includes(a.status),
  ).length;
  const rejections = apps.filter((a) => a.status === "rejected").length;
  const pending = apps.filter((a) => a.status === "pending_approval").length;
  const offers = apps.filter((a) => ["offer", "accepted"].includes(a.status)).length;
  const acceptedOffer = apps.some((a) => a.status === "accepted");

  const scored = jobs.filter((j) => j.score != null);
  const avgScore = scored.length
    ? Math.round(scored.reduce((s, j) => s + Number(j.score), 0) / scored.length)
    : 0;

  const withSalary = jobs.filter((j) => j.salary_min != null || j.salary_max != null);
  const avgSalary = withSalary.length
    ? Math.round(
        withSalary.reduce((s, j) => {
          const min = Number(j.salary_min ?? j.salary_max);
          const max = Number(j.salary_max ?? j.salary_min);
          return s + (min + max) / 2;
        }, 0) / withSalary.length,
      )
    : 0;

  const responded = apps.filter((a) =>
    ["screening", "interview", "offer", "accepted", "rejected"].includes(a.status),
  ).length;
  const responseRate = jobsApplied > 0 ? responded / jobsApplied : 0;

  const companyCount = new Map<string, number>();
  for (const j of jobs) {
    companyCount.set(j.company_name, (companyCount.get(j.company_name) || 0) + 1);
  }
  const topCompanies = [...companyCount.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([name, count]) => ({ name, count }));

  const techCount = new Map<string, number>();
  for (const row of techRes.data || []) {
    const arr = Array.isArray(row.technologies)
      ? row.technologies
      : typeof row.technologies === "string"
        ? JSON.parse(row.technologies || "[]")
        : [];
    for (const t of arr as string[]) techCount.set(t, (techCount.get(t) || 0) + 1);
  }
  const topTechnologies = [...techCount.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([name, count]) => ({ name, count }));

  const recentAlerts = (alertsRes.data || []).map((a) => ({
    id: Number(a.id),
    type: String(a.type),
    title: String(a.title),
    message: String(a.message),
    created_at: String(a.created_at),
    read: a.read ? 1 : 0,
  }));

  const last = searchRes.data?.[0];
  const lastSearch = last
    ? {
        id: Number(last.id),
        started_at: String(last.started_at),
        finished_at: last.finished_at ? String(last.finished_at) : null,
        jobs_new: Number(last.jobs_new || 0),
        auto_applied: Number(last.auto_applied || 0),
        pending: Number(last.pending || 0),
        status: String(last.status),
      }
    : null;

  return {
    jobsFound,
    jobsApplied,
    interviews,
    rejections,
    pending,
    offers,
    avgScore,
    avgSalary,
    responseRate,
    topCompanies,
    topTechnologies,
    recentAlerts,
    lastSearch,
    acceptedOffer,
    system,
  };
}
