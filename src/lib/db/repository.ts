import { getDb } from "../db/client";
import { CANDIDATE_DEFAULT } from "../config";
import type {
  ApplicationRow,
  Candidate,
  DashboardStats,
  JobRow,
} from "../types";

export function ensureCandidate(): Candidate {
  const db = getDb();
  const existing = db.prepare("SELECT * FROM candidate WHERE id = 1").get() as
    | Candidate
    | undefined;
  if (existing) return existing;

  db.prepare(
    `INSERT INTO candidate (
      id, full_name, email, location, languages, years_experience, summary,
      skills, leadership, preferred_remote, min_salary_usd,
      target_technologies, target_companies, cv_base, keywords, strategy_notes
    ) VALUES (1, @full_name, @email, @location, @languages, @years_experience, @summary,
      @skills, @leadership, @preferred_remote, @min_salary_usd,
      @target_technologies, @target_companies, @cv_base, @keywords, @strategy_notes)`,
  ).run({
    full_name: CANDIDATE_DEFAULT.full_name,
    email: CANDIDATE_DEFAULT.email,
    location: CANDIDATE_DEFAULT.location,
    languages: JSON.stringify(CANDIDATE_DEFAULT.languages),
    years_experience: CANDIDATE_DEFAULT.years_experience,
    summary: CANDIDATE_DEFAULT.summary,
    skills: JSON.stringify(CANDIDATE_DEFAULT.skills),
    leadership: CANDIDATE_DEFAULT.leadership ? 1 : 0,
    preferred_remote: CANDIDATE_DEFAULT.preferred_remote,
    min_salary_usd: CANDIDATE_DEFAULT.min_salary_usd,
    target_technologies: JSON.stringify(CANDIDATE_DEFAULT.target_technologies),
    target_companies: JSON.stringify(CANDIDATE_DEFAULT.target_companies),
    cv_base: CANDIDATE_DEFAULT.cv_base,
    keywords: JSON.stringify(CANDIDATE_DEFAULT.keywords),
    strategy_notes: "",
  });

  return db.prepare("SELECT * FROM candidate WHERE id = 1").get() as Candidate;
}

export function updateCandidate(patch: Partial<Candidate>) {
  const db = getDb();
  ensureCandidate();
  const allowed = [
    "full_name",
    "email",
    "location",
    "languages",
    "years_experience",
    "summary",
    "skills",
    "leadership",
    "preferred_remote",
    "min_salary_usd",
    "target_technologies",
    "target_companies",
    "cv_base",
    "keywords",
    "strategy_notes",
  ] as const;

  const sets: string[] = [];
  const params: Record<string, unknown> = {};
  for (const key of allowed) {
    if (patch[key] !== undefined) {
      sets.push(`${key} = @${key}`);
      params[key] = patch[key];
    }
  }
  if (!sets.length) return ensureCandidate();
  sets.push("updated_at = datetime('now')");
  db.prepare(`UPDATE candidate SET ${sets.join(", ")} WHERE id = 1`).run(params);
  return ensureCandidate();
}

export function logAgent(action: string, details: unknown = {}, level = "info") {
  getDb()
    .prepare(
      `INSERT INTO agent_log (level, action, details) VALUES (?, ?, ?)`,
    )
    .run(level, action, JSON.stringify(details));
}

export function getJobs(opts?: {
  decision?: string;
  status?: string;
  minScore?: number;
  limit?: number;
}): JobRow[] {
  const db = getDb();
  const clauses: string[] = ["is_duplicate = 0"];
  const params: Record<string, unknown> = {};
  if (opts?.decision) {
    clauses.push("decision = @decision");
    params.decision = opts.decision;
  }
  if (opts?.status) {
    clauses.push("status = @status");
    params.status = opts.status;
  }
  if (opts?.minScore != null) {
    clauses.push("score >= @minScore");
    params.minScore = opts.minScore;
  }
  const limit = opts?.limit ?? 100;
  return db
    .prepare(
      `SELECT * FROM jobs WHERE ${clauses.join(" AND ")} ORDER BY score DESC, published_at DESC LIMIT ${limit}`,
    )
    .all(params) as JobRow[];
}

export function getJob(id: number): JobRow | undefined {
  return getDb().prepare("SELECT * FROM jobs WHERE id = ?").get(id) as
    | JobRow
    | undefined;
}

export function getApplications(status?: string): (ApplicationRow & {
  job_title?: string;
  job_score?: number;
  job_url?: string;
})[] {
  const db = getDb();
  if (status) {
    return db
      .prepare(
        `SELECT a.*, j.title as job_title, j.score as job_score, j.url as job_url
         FROM applications a JOIN jobs j ON j.id = a.job_id
         WHERE a.status = ? ORDER BY a.updated_at DESC`,
      )
      .all(status) as (ApplicationRow & {
      job_title?: string;
      job_score?: number;
      job_url?: string;
    })[];
  }
  return db
    .prepare(
      `SELECT a.*, j.title as job_title, j.score as job_score, j.url as job_url
       FROM applications a JOIN jobs j ON j.id = a.job_id
       ORDER BY a.updated_at DESC`,
    )
    .all() as (ApplicationRow & {
    job_title?: string;
    job_score?: number;
    job_url?: string;
  })[];
}

export function getDashboardStats(): DashboardStats {
  const db = getDb();
  ensureCandidate();

  const jobsFound = (
    db.prepare("SELECT COUNT(*) as c FROM jobs WHERE is_duplicate = 0").get() as {
      c: number;
    }
  ).c;

  const jobsApplied = (
    db
      .prepare(
        `SELECT COUNT(*) as c FROM applications WHERE status IN ('applied','screening','interview','offer','accepted','rejected')`,
      )
      .get() as { c: number }
  ).c;

  const interviews = (
    db
      .prepare(
        `SELECT COUNT(*) as c FROM applications WHERE status IN ('interview','offer','accepted')`,
      )
      .get() as { c: number }
  ).c;

  const rejections = (
    db
      .prepare(`SELECT COUNT(*) as c FROM applications WHERE status = 'rejected'`)
      .get() as { c: number }
  ).c;

  const pending = (
    db
      .prepare(
        `SELECT COUNT(*) as c FROM applications WHERE status = 'pending_approval'`,
      )
      .get() as { c: number }
  ).c;

  const offers = (
    db
      .prepare(
        `SELECT COUNT(*) as c FROM applications WHERE status IN ('offer','accepted')`,
      )
      .get() as { c: number }
  ).c;

  const acceptedOffer =
    (
      db
        .prepare(
          `SELECT COUNT(*) as c FROM applications WHERE status = 'accepted'`,
        )
        .get() as { c: number }
    ).c > 0;

  const avgScore = (
    db
      .prepare(
        `SELECT AVG(score) as a FROM jobs WHERE score IS NOT NULL AND is_duplicate = 0`,
      )
      .get() as { a: number | null }
  ).a;

  const avgSalary = (
    db
      .prepare(
        `SELECT AVG((COALESCE(salary_min, salary_max) + COALESCE(salary_max, salary_min)) / 2.0) as a
         FROM jobs WHERE (salary_min IS NOT NULL OR salary_max IS NOT NULL) AND is_duplicate = 0`,
      )
      .get() as { a: number | null }
  ).a;

  const responded = (
    db
      .prepare(
        `SELECT COUNT(*) as c FROM applications WHERE status IN ('screening','interview','offer','accepted','rejected')`,
      )
      .get() as { c: number }
  ).c;

  const responseRate = jobsApplied > 0 ? responded / jobsApplied : 0;

  const topCompanies = db
    .prepare(
      `SELECT company_name as name, COUNT(*) as count FROM jobs
       WHERE is_duplicate = 0 GROUP BY company_name ORDER BY count DESC LIMIT 8`,
    )
    .all() as { name: string; count: number }[];

  const techRows = db
    .prepare(`SELECT technologies FROM jobs WHERE is_duplicate = 0`)
    .all() as { technologies: string }[];
  const techCount = new Map<string, number>();
  for (const row of techRows) {
    try {
      const arr = JSON.parse(row.technologies || "[]") as string[];
      for (const t of arr) techCount.set(t, (techCount.get(t) || 0) + 1);
    } catch {
      /* ignore */
    }
  }
  const topTechnologies = [...techCount.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([name, count]) => ({ name, count }));

  const recentAlerts = db
    .prepare(
      `SELECT id, type, title, message, created_at, read FROM alerts ORDER BY created_at DESC LIMIT 12`,
    )
    .all() as DashboardStats["recentAlerts"];

  const lastSearch = db
    .prepare(
      `SELECT id, started_at, finished_at, jobs_new, auto_applied, pending, status
       FROM search_runs ORDER BY id DESC LIMIT 1`,
    )
    .get() as DashboardStats["lastSearch"];

  return {
    jobsFound,
    jobsApplied,
    interviews,
    rejections,
    pending,
    offers,
    avgScore: Math.round(avgScore || 0),
    avgSalary: Math.round(avgSalary || 0),
    responseRate,
    topCompanies,
    topTechnologies,
    recentAlerts,
    lastSearch: lastSearch || null,
    acceptedOffer,
  };
}
