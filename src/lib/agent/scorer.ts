import { SCORE_THRESHOLDS } from "../config";
import type { Candidate, Decision, RawJob, ScoreBreakdown } from "../types";
import {
  detectRemoteType,
  detectSeniority,
  extractTechnologies,
  hoursSince,
  normalizeCompany,
  parseJsonArray,
} from "./utils";

function clamp(n: number, min = 0, max = 100) {
  return Math.max(min, Math.min(max, Math.round(n)));
}

function techMatchScore(jobTechs: string[], candidateSkills: string[]): number {
  if (jobTechs.length === 0) return 55;
  const cand = candidateSkills.map((s) => s.toLowerCase());
  const priorityBoost = ["angular", "typescript", "postgresql", "supabase", "laravel", "php", "python", "docker"];
  let hits = 0;
  let weight = 0;
  for (const t of jobTechs) {
    const tl = t.toLowerCase();
    const isPriority = priorityBoost.some((p) => tl.includes(p) || p.includes(tl));
    const w = isPriority ? 2 : 1;
    weight += w;
    if (cand.some((c) => c.includes(tl) || tl.includes(c))) hits += w;
  }
  return clamp((hits / Math.max(weight, 1)) * 100);
}

function salaryScore(job: RawJob, minSalary: number): number {
  const max = job.salaryMax ?? job.salaryMin ?? null;
  const min = job.salaryMin ?? job.salaryMax ?? null;
  if (max == null && min == null) return 60; // unknown — neutral-positive for remote senior roles
  const mid = ((min ?? max!) + (max ?? min!)) / 2;
  if (mid >= minSalary * 1.4) return 100;
  if (mid >= minSalary * 1.15) return 92;
  if (mid >= minSalary) return 82;
  if (mid >= minSalary * 0.85) return 65;
  if (mid >= minSalary * 0.7) return 45;
  return 25;
}

function seniorityScore(job: RawJob, years: number, leadership: boolean): number {
  const seniority = job.seniority || detectSeniority(job.title, job.description);
  if (seniority === "junior" && years >= 5) return 25;
  if (seniority === "mid" && years >= 5) return 70;
  if (seniority === "senior") return years >= 5 ? 95 : 75;
  if (seniority === "lead") return leadership ? 98 : 80;
  if (seniority === "principal") return years >= 7 && leadership ? 90 : 70;
  return 80;
}

function languageScore(job: RawJob, languages: string[]): number {
  const text = `${job.title} ${job.description || ""}`.toLowerCase();
  const hasEnglish = languages.some((l) => /inglés|english/i.test(l));
  const requiresNativeEnglish =
    /\bnative english\b|\benglish native\b|\bfluent english required\b/.test(text);
  if (requiresNativeEnglish && !languages.some((l) => /nativo.*inglés|english native/i.test(l)))
    return 45;
  if (/\benglish\b|\binglés\b/.test(text) && hasEnglish) return 90;
  if (/chile|latam|latin america|español|spanish|south america/i.test(text)) return 95;
  return 80;
}

function remoteScore(job: RawJob, preferred: string): number {
  const type = job.remoteType || detectRemoteType(job.location, job.description);
  if (preferred === "remote") {
    if (type === "remote") return 100;
    if (type === "hybrid") return 78;
    if (type === "unknown") {
      if (/chile|latam|americas|worldwide|anywhere/i.test(job.location || "")) return 70;
      return 55;
    }
    return 20;
  }
  if (type === "hybrid") return 90;
  if (type === "remote") return 85;
  return 50;
}

function stabilityScore(companyName: string, targetCompanies: string[]): number {
  const n = normalizeCompany(companyName);
  const isTarget = targetCompanies.some((c) => {
    const cn = normalizeCompany(c);
    return n.includes(cn) || cn.includes(n);
  });
  const bigStable = [
    "microsoft",
    "google",
    "amazon",
    "stripe",
    "shopify",
    "cloudflare",
    "gitlab",
    "canonical",
    "accenture",
    "epam",
    "mercado libre",
    "mercadolibre",
  ];
  if (bigStable.some((b) => n.includes(b))) return 95;
  if (isTarget) return 88;
  if (/consulting|staffing|outsourcing|nearshore/i.test(companyName)) return 55;
  return 65;
}

function growthScore(job: RawJob): number {
  const text = `${job.title} ${job.description || ""}`.toLowerCase();
  let score = 60;
  if (/\b(ai|llm|machine learning|agentic|mcp|genai)\b/.test(text)) score += 20;
  if (/\b(lead|growth|career|mentorship|ownership)\b/.test(text)) score += 10;
  if (/\b(legacy|maintenance only|bug fix)\b/.test(text)) score -= 15;
  if (/\b(typescript|react|angular|kubernetes|aws|azure)\b/.test(text)) score += 8;
  return clamp(score);
}

function culturalScore(job: RawJob): number {
  const text = `${job.title} ${job.description || ""}`.toLowerCase();
  let score = 65;
  if (/\b(work.?life|flexible|async|wellness|unlimited pto|balance)\b/.test(text)) score += 20;
  if (/\b(crunch|on.?call heavy|hustle culture)\b/.test(text)) score -= 25;
  if (/\b(inclusive|diversity|psychological safety)\b/.test(text)) score += 8;
  if (/\b(startup|early stage)\b/.test(text)) score += 5;
  return clamp(score);
}

function freshnessScore(publishedAt?: string | null): number {
  const h = hoursSince(publishedAt);
  if (h == null) return 55;
  if (h <= 24) return 100;
  if (h <= 48) return 90;
  if (h <= 168) return 75;
  if (h <= 336) return 55;
  return 30;
}

function companyPriorityScore(companyName: string, targets: string[]): number {
  const n = normalizeCompany(companyName);
  for (const t of targets) {
    const tn = normalizeCompany(t);
    if (n === tn || n.includes(tn) || tn.includes(n)) return 100;
  }
  return 40;
}

export function scoreJob(job: RawJob, candidate: Candidate): ScoreBreakdown {
  const skills = parseJsonArray(candidate.skills);
  const languages = parseJsonArray(candidate.languages);
  const targets = parseJsonArray(candidate.target_companies);
  const techs =
    job.technologies && job.technologies.length > 0
      ? job.technologies
      : extractTechnologies(`${job.title} ${job.description || ""}`);

  const technical = techMatchScore(techs, skills);
  const salary = salaryScore(job, candidate.min_salary_usd);
  const seniority = seniorityScore(job, candidate.years_experience, !!candidate.leadership);
  const language = languageScore(job, languages);
  const remote = remoteScore(job, candidate.preferred_remote);
  const stability = stabilityScore(job.companyName, targets);
  const growth = growthScore(job);
  const cultural = culturalScore(job);
  const freshness = freshnessScore(job.publishedAt);
  const company_priority = companyPriorityScore(job.companyName, targets);

  // Weighted total — salary, remote, technical and seniority dominate
  const total = clamp(
    technical * 0.22 +
      salary * 0.14 +
      seniority * 0.14 +
      remote * 0.16 +
      language * 0.06 +
      stability * 0.08 +
      growth * 0.08 +
      cultural * 0.04 +
      freshness * 0.04 +
      company_priority * 0.04,
  );

  const reasons: string[] = [];
  if (technical >= 80) reasons.push("Alto match técnico");
  if (technical < 50) reasons.push("Gap técnico relevante");
  if (remote >= 90) reasons.push("Modalidad remota alineada");
  if (remote < 40) reasons.push("Presencial / poco compatible");
  if (company_priority >= 90) reasons.push("Empresa objetivo");
  if (freshness >= 90) reasons.push("Publicada < 48h");
  if (salary >= 85) reasons.push("Salario competitivo");
  if (seniority >= 90) reasons.push("Seniority alineada");

  return {
    technical,
    salary,
    seniority,
    language,
    remote,
    stability,
    growth,
    cultural,
    freshness,
    company_priority,
    total,
    reasons,
  };
}

export function decide(score: number): Decision {
  if (score > SCORE_THRESHOLDS.autoApply) return "auto_apply";
  if (score >= SCORE_THRESHOLDS.pendingApproval) return "pending_approval";
  return "discard";
}
