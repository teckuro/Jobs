export type RemoteType = "remote" | "hybrid" | "onsite" | "unknown";
export type Decision = "auto_apply" | "pending_approval" | "discard";
export type JobStatus =
  | "new"
  | "analyzed"
  | "applied"
  | "discarded"
  | "expired";
export type ApplicationStatus =
  | "draft"
  | "pending_approval"
  | "applied"
  | "screening"
  | "interview"
  | "offer"
  | "rejected"
  | "accepted"
  | "withdrawn";

export interface Candidate {
  id: number;
  full_name: string;
  email: string | null;
  location: string;
  languages: string;
  years_experience: number;
  summary: string | null;
  skills: string;
  leadership: number;
  preferred_remote: string;
  min_salary_usd: number;
  target_technologies: string;
  target_companies: string;
  cv_base: string | null;
  keywords: string;
  strategy_notes: string;
}

export interface ScoreBreakdown {
  technical: number;
  salary: number;
  seniority: number;
  language: number;
  remote: number;
  stability: number;
  growth: number;
  cultural: number;
  freshness: number;
  company_priority: number;
  total: number;
  reasons: string[];
}

export interface RawJob {
  externalId: string;
  source: string;
  title: string;
  companyName: string;
  url: string;
  description?: string;
  location?: string;
  remoteType?: RemoteType;
  salaryMin?: number | null;
  salaryMax?: number | null;
  salaryCurrency?: string;
  salaryRaw?: string;
  technologies?: string[];
  seniority?: string;
  publishedAt?: string | null;
}

export interface JobRow {
  id: number;
  external_id: string;
  source: string;
  title: string;
  company_name: string;
  company_id: number | null;
  url: string;
  description: string | null;
  location: string | null;
  remote_type: string | null;
  salary_min: number | null;
  salary_max: number | null;
  salary_currency: string | null;
  salary_raw: string | null;
  technologies: string;
  seniority: string | null;
  published_at: string | null;
  fingerprint: string;
  score: number | null;
  score_breakdown: string;
  decision: string | null;
  status: string;
  salary_changed: number;
  previous_salary_raw: string | null;
  is_duplicate: number;
  duplicate_of: number | null;
  created_at: string;
  updated_at: string;
}

export interface ApplicationRow {
  id: number;
  job_id: number;
  company_name: string;
  applied_at: string | null;
  status: string;
  stage: string | null;
  contact_name: string | null;
  contact_email: string | null;
  recruiter_linkedin: string | null;
  probability: number;
  observations: string;
  last_interaction: string | null;
  cv_variant: string | null;
  cover_letter: string | null;
  rejection_reason: string | null;
  offer_salary: number | null;
  offer_details: string | null;
  created_at: string;
  updated_at: string;
}

export interface DashboardStats {
  jobsFound: number;
  jobsApplied: number;
  interviews: number;
  rejections: number;
  pending: number;
  offers: number;
  avgScore: number;
  avgSalary: number;
  responseRate: number;
  topCompanies: { name: string; count: number }[];
  topTechnologies: { name: string; count: number }[];
  recentAlerts: {
    id: number;
    type: string;
    title: string;
    message: string;
    created_at: string;
    read: number;
  }[];
  lastSearch: {
    id: number;
    started_at: string;
    finished_at: string | null;
    jobs_new: number;
    auto_applied: number;
    pending: number;
    status: string;
  } | null;
  acceptedOffer: boolean;
}

export const TARGET_COMPANIES = [
  "Microsoft",
  "Google",
  "Amazon",
  "Mercado Libre",
  "Nubank",
  "Rappi",
  "NotCo",
  "Buk",
  "Betterfly",
  "Globant",
  "Accenture",
  "ThoughtWorks",
  "EPAM",
  "Toptal",
  "BairesDev",
  "X-Team",
  "Canonical",
  "GitLab",
  "Cloudflare",
  "Stripe",
  "Shopify",
  "OpenAI",
  "Anthropic",
  "Vercel",
  "Supabase",
] as const;

export const PRIORITY_TECH = [
  "Angular",
  "React",
  "Node",
  "TypeScript",
  "Python",
  "Go",
  "PHP",
  "Laravel",
  "PostgreSQL",
  "Supabase",
  "Docker",
  "Kubernetes",
  "AWS",
  "Azure",
  "GraphQL",
  "AI",
  "LLM",
  "MCP",
  "Agentic AI",
] as const;

export const SEARCH_SOURCES = [
  "RemoteOK",
  "Remotive",
  "Jobicy",
  "Arbeitnow",
  "Himalayas",
  "TargetCompanies",
  "ChileLocal",
] as const;
