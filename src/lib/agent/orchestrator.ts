import { getDb } from "../db/client";
import {
  ensureCandidate,
  getJob,
  logAgent,
} from "../db/repository";
import { decide, scoreJob } from "./scorer";
import { researchCompany } from "./research";
import { fetchAllSources } from "../sources";
import { generateCoverLetter, optimizeCvForJob } from "../cv/optimize";
import {
  detectRemoteType,
  detectSeniority,
  extractTechnologies,
  jobFingerprint,
  normalizeCompany,
  slugify,
} from "./utils";
import type { RawJob } from "../types";

export interface HuntResult {
  runId: number;
  jobsFound: number;
  jobsNew: number;
  jobsUpdated: number;
  autoApplied: number;
  pending: number;
  discarded: number;
  errors: { source: string; error: string }[];
  topNew: { id: number; title: string; company: string; score: number; decision: string }[];
  acceptedOfferExists: boolean;
}

function upsertCompany(name: string) {
  const db = getDb();
  const slug = slugify(name);
  const intel = researchCompany(name);
  const existing = db
    .prepare("SELECT id FROM companies WHERE slug = ? OR name = ?")
    .get(slug, name) as { id: number } | undefined;

  if (existing) {
    db.prepare(
      `UPDATE companies SET
        product = @product, culture = @culture, tech_stack = @tech_stack,
        benefits = @benefits, ceo = @ceo, funding = @funding,
        glassdoor_rating = @glassdoor_rating, news_summary = @news_summary,
        stability_score = @stability_score, website = @website,
        careers_url = @careers_url, research_json = @research_json,
        researched_at = datetime('now'), updated_at = datetime('now')
       WHERE id = @id`,
    ).run({
      id: existing.id,
      product: intel.product,
      culture: intel.culture,
      tech_stack: JSON.stringify(intel.tech_stack),
      benefits: intel.benefits,
      ceo: intel.ceo,
      funding: intel.funding,
      glassdoor_rating: intel.glassdoor_rating,
      news_summary: intel.news_summary,
      stability_score: intel.stability_score,
      website: intel.website || null,
      careers_url: intel.careers_url || null,
      research_json: JSON.stringify(intel),
    });
    return existing.id;
  }

  const info = db
    .prepare(
      `INSERT INTO companies (
        name, slug, website, careers_url, product, culture, tech_stack,
        benefits, ceo, funding, glassdoor_rating, news_summary,
        stability_score, research_json, researched_at
      ) VALUES (
        @name, @slug, @website, @careers_url, @product, @culture, @tech_stack,
        @benefits, @ceo, @funding, @glassdoor_rating, @news_summary,
        @stability_score, @research_json, datetime('now')
      )`,
    )
    .run({
      name,
      slug,
      website: intel.website || null,
      careers_url: intel.careers_url || null,
      product: intel.product,
      culture: intel.culture,
      tech_stack: JSON.stringify(intel.tech_stack),
      benefits: intel.benefits,
      ceo: intel.ceo,
      funding: intel.funding,
      glassdoor_rating: intel.glassdoor_rating,
      news_summary: intel.news_summary,
      stability_score: intel.stability_score,
      research_json: JSON.stringify(intel),
    });
  return Number(info.lastInsertRowid);
}

function createAlert(
  type: string,
  title: string,
  message: string,
  jobId?: number,
  companyId?: number,
) {
  getDb()
    .prepare(
      `INSERT INTO alerts (type, title, message, job_id, company_id) VALUES (?, ?, ?, ?, ?)`,
    )
    .run(type, title, message, jobId ?? null, companyId ?? null);
}

function prepareRaw(job: RawJob): RawJob {
  const description = job.description || "";
  const techs =
    job.technologies && job.technologies.length
      ? job.technologies
      : extractTechnologies(`${job.title} ${description}`);
  return {
    ...job,
    technologies: techs,
    seniority: job.seniority || detectSeniority(job.title, description),
    remoteType: job.remoteType || detectRemoteType(job.location, description),
  };
}

function applyToJob(jobId: number, mode: "auto" | "approved") {
  const db = getDb();
  const candidate = ensureCandidate();
  const job = getJob(jobId);
  if (!job) throw new Error("Job not found");

  const breakdown = JSON.parse(job.score_breakdown || "{}");
  const raw: RawJob = {
    externalId: job.external_id,
    source: job.source,
    title: job.title,
    companyName: job.company_name,
    url: job.url,
    description: job.description || undefined,
    location: job.location || undefined,
    remoteType: (job.remote_type as RawJob["remoteType"]) || undefined,
    salaryMin: job.salary_min,
    salaryMax: job.salary_max,
    salaryCurrency: job.salary_currency || undefined,
    salaryRaw: job.salary_raw || undefined,
    technologies: JSON.parse(job.technologies || "[]"),
    seniority: job.seniority || undefined,
    publishedAt: job.published_at,
  };

  const intel = researchCompany(job.company_name);
  const cv = optimizeCvForJob(candidate, raw, {
    technical: 0,
    salary: 0,
    seniority: 0,
    language: 0,
    remote: 0,
    stability: 0,
    growth: 0,
    cultural: 0,
    freshness: 0,
    company_priority: 0,
    total: job.score || 0,
    reasons: breakdown.reasons || [],
    ...breakdown,
  });
  const letter = generateCoverLetter(candidate, raw, intel);

  const existing = db
    .prepare("SELECT id, status FROM applications WHERE job_id = ?")
    .get(jobId) as { id: number; status: string } | undefined;

  if (existing) {
    db.prepare(
      `UPDATE applications SET
        status = 'applied', stage = 'submitted', applied_at = datetime('now'),
        cv_variant = @cv, cover_letter = @letter,
        probability = @probability, observations = @obs,
        last_interaction = datetime('now'), updated_at = datetime('now')
       WHERE id = @id`,
    ).run({
      id: existing.id,
      cv,
      letter,
      probability: Math.min(0.95, (job.score || 50) / 100),
      obs: mode === "auto" ? "Auto-aplicado por score > 90" : "Aprobado manualmente y aplicado",
    });
  } else {
    db.prepare(
      `INSERT INTO applications (
        job_id, company_name, applied_at, status, stage, probability,
        observations, last_interaction, cv_variant, cover_letter
      ) VALUES (
        @job_id, @company_name, datetime('now'), 'applied', 'submitted', @probability,
        @obs, datetime('now'), @cv, @letter
      )`,
    ).run({
      job_id: jobId,
      company_name: job.company_name,
      probability: Math.min(0.95, (job.score || 50) / 100),
      obs: mode === "auto" ? "Auto-aplicado por score > 90" : "Aprobado manualmente y aplicado",
      cv,
      letter,
    });
  }

  db.prepare(
    `UPDATE jobs SET status = 'applied', decision = 'auto_apply', updated_at = datetime('now') WHERE id = ?`,
  ).run(jobId);

  createAlert(
    "high_score",
    mode === "auto" ? "Auto-aplicación" : "Aplicación enviada",
    `${job.title} @ ${job.company_name} (score ${job.score})`,
    jobId,
  );

  logAgent("apply", { jobId, mode, score: job.score, company: job.company_name });
}

export function approveAndApply(jobId: number) {
  applyToJob(jobId, "approved");
  return getJob(jobId);
}

export function rejectPending(jobId: number, reason = "Descartado por el candidato") {
  const db = getDb();
  db.prepare(
    `UPDATE jobs SET status = 'discarded', decision = 'discard', updated_at = datetime('now') WHERE id = ?`,
  ).run(jobId);
  db.prepare(
    `UPDATE applications SET status = 'withdrawn', observations = ?, updated_at = datetime('now'), last_interaction = datetime('now') WHERE job_id = ?`,
  ).run(reason, jobId);
  logAgent("reject_pending", { jobId, reason });
}

export function markRejected(applicationId: number, reason: string) {
  const db = getDb();
  const app = db
    .prepare("SELECT * FROM applications WHERE id = ?")
    .get(applicationId) as { id: number; job_id: number; company_name: string } | undefined;
  if (!app) throw new Error("Application not found");

  db.prepare(
    `UPDATE applications SET status = 'rejected', rejection_reason = ?, stage = 'closed',
     updated_at = datetime('now'), last_interaction = datetime('now') WHERE id = ?`,
  ).run(reason, applicationId);

  // Learning loop
  const cause = analyzeRejection(reason);
  const action = suggestStrategyUpdate(cause);
  db.prepare(
    `INSERT INTO learning_insights (application_id, cause, action_taken, keyword_changes, ranking_changes)
     VALUES (?, ?, ?, ?, ?)`,
  ).run(
    applicationId,
    cause,
    action.action,
    JSON.stringify(action.keywords),
    JSON.stringify(action.ranking),
  );

  const candidate = ensureCandidate();
  const keywords = JSON.parse(candidate.keywords || "[]") as string[];
  const merged = [...new Set([...action.keywords, ...keywords])].slice(0, 40);
  db.prepare(
    `UPDATE candidate SET keywords = ?, strategy_notes = trim(COALESCE(strategy_notes,'') || char(10) || ?), updated_at = datetime('now') WHERE id = 1`,
  ).run(JSON.stringify(merged), `[Aprendizaje] ${action.action}`);

  logAgent("rejection_learning", { applicationId, cause, action });
  return { cause, action };
}

function analyzeRejection(reason: string): string {
  const r = reason.toLowerCase();
  if (/salary|compensat|salario/.test(r)) return "Expectativa salarial desalineada";
  if (/experience|seniority|años/.test(r)) return "Seniority percibida insuficiente o excesiva";
  if (/stack|technolog|angular|react|skill/.test(r)) return "Gap de tecnologías vs requisitos";
  if (/english|inglés|language/.test(r)) return "Barrera de idioma";
  if (/location|timezone|visa|remoto|onsite/.test(r)) return "Restricción de ubicación/modalidad";
  if (/culture|fit/.test(r)) return "Culture fit";
  return "Rechazo genérico / competencia alta";
}

function suggestStrategyUpdate(cause: string) {
  switch (cause) {
    case "Gap de tecnologías vs requisitos":
      return {
        action: "Priorizar keywords de stack demandado y proyectos demostrables en CV",
        keywords: ["TypeScript", "System Design", "CI/CD", "Cloud"],
        ranking: { technical: +5 },
      };
    case "Barrera de idioma":
      return {
        action: "Resaltar inglés técnico en resumen y preparar screening calls en inglés",
        keywords: ["English", "Async communication", "Documentation"],
        ranking: { language: +5 },
      };
    case "Expectativa salarial desalineada":
      return {
        action: "Calibrar min_salary y filtrar roles sin banda salarial transparente",
        keywords: ["Compensation band", "Equity"],
        ranking: { salary: +3 },
      };
    case "Restricción de ubicación/modalidad":
      return {
        action: "Priorizar fuentes 100% remote worldwide y empresas remote-first",
        keywords: ["Remote Worldwide", "Async", "Distributed"],
        ranking: { remote: +5 },
      };
    default:
      return {
        action: "Aumentar volumen en empresas objetivo y mejorar personalización de cartas",
        keywords: ["Impact metrics", "Leadership", "Ownership"],
        ranking: { cultural: +2 },
      };
  }
}

export async function runHuntCycle(): Promise<HuntResult> {
  const db = getDb();
  const candidate = ensureCandidate();

  const accepted = (
    db
      .prepare(`SELECT COUNT(*) as c FROM applications WHERE status = 'accepted'`)
      .get() as { c: number }
  ).c;
  if (accepted > 0) {
    logAgent("hunt_skipped", { reason: "accepted_offer_exists" });
    return {
      runId: 0,
      jobsFound: 0,
      jobsNew: 0,
      jobsUpdated: 0,
      autoApplied: 0,
      pending: 0,
      discarded: 0,
      errors: [],
      topNew: [],
      acceptedOfferExists: true,
    };
  }

  const runInfo = db
    .prepare(`INSERT INTO search_runs (status) VALUES ('running')`)
    .run();
  const runId = Number(runInfo.lastInsertRowid);

  logAgent("hunt_start", { runId });

  const { jobs, errors, sourcesQueried } = await fetchAllSources();

  let jobsNew = 0;
  let jobsUpdated = 0;
  let autoApplied = 0;
  let pending = 0;
  let discarded = 0;
  const topNew: HuntResult["topNew"] = [];

  const fingerprintsSeen = new Map<string, number>();

  for (const rawInput of jobs) {
    const raw = prepareRaw(rawInput);
    if (!raw.url || !raw.title || !raw.companyName) continue;

    const fingerprint = jobFingerprint(raw);
    const companyId = upsertCompany(raw.companyName);

    const existingByExt = db
      .prepare(`SELECT * FROM jobs WHERE source = ? AND external_id = ?`)
      .get(raw.source, raw.externalId) as
      | {
          id: number;
          salary_raw: string | null;
          fingerprint: string;
        }
      | undefined;

    const existingByFp = db
      .prepare(`SELECT id FROM jobs WHERE fingerprint = ?`)
      .get(fingerprint) as { id: number } | undefined;

    const breakdown = scoreJob(raw, candidate);
    const decision = decide(breakdown.total);
    const salaryRaw =
      raw.salaryRaw ||
      (raw.salaryMin || raw.salaryMax
        ? `${raw.salaryMin ?? "?"} - ${raw.salaryMax ?? "?"} ${raw.salaryCurrency || "USD"}`
        : null);

    let jobId: number;
    let isNew = false;

    if (existingByExt) {
      const salaryChanged =
        salaryRaw &&
        existingByExt.salary_raw &&
        salaryRaw !== existingByExt.salary_raw
          ? 1
          : 0;
      db.prepare(
        `UPDATE jobs SET
          title = @title, company_name = @company_name, company_id = @company_id,
          url = @url, description = @description, location = @location,
          remote_type = @remote_type, salary_min = @salary_min, salary_max = @salary_max,
          salary_currency = @salary_currency, salary_raw = @salary_raw,
          technologies = @technologies, seniority = @seniority,
          published_at = @published_at, fingerprint = @fingerprint,
          score = @score, score_breakdown = @score_breakdown, decision = @decision,
          salary_changed = CASE WHEN @salary_changed = 1 THEN 1 ELSE salary_changed END,
          previous_salary_raw = CASE WHEN @salary_changed = 1 THEN salary_raw ELSE previous_salary_raw END,
          updated_at = datetime('now')
         WHERE id = @id`,
      ).run({
        id: existingByExt.id,
        title: raw.title,
        company_name: raw.companyName,
        company_id: companyId,
        url: raw.url,
        description: raw.description || null,
        location: raw.location || null,
        remote_type: raw.remoteType || null,
        salary_min: raw.salaryMin ?? null,
        salary_max: raw.salaryMax ?? null,
        salary_currency: raw.salaryCurrency || "USD",
        salary_raw: salaryRaw,
        technologies: JSON.stringify(raw.technologies || []),
        seniority: raw.seniority || null,
        published_at: raw.publishedAt || null,
        fingerprint,
        score: breakdown.total,
        score_breakdown: JSON.stringify(breakdown),
        decision,
        salary_changed: salaryChanged,
      });
      jobId = existingByExt.id;
      jobsUpdated++;
      if (salaryChanged) {
        createAlert(
          "salary_change",
          "Cambio salarial detectado",
          `${raw.title} @ ${raw.companyName}: ${salaryRaw}`,
          jobId,
          companyId,
        );
      }
    } else {
      const isDup = existingByFp || fingerprintsSeen.has(fingerprint);
      const dupOf = existingByFp?.id || fingerprintsSeen.get(fingerprint) || null;
      const info = db
        .prepare(
          `INSERT INTO jobs (
            external_id, source, title, company_name, company_id, url, description,
            location, remote_type, salary_min, salary_max, salary_currency, salary_raw,
            technologies, seniority, published_at, fingerprint, score, score_breakdown,
            decision, status, is_duplicate, duplicate_of
          ) VALUES (
            @external_id, @source, @title, @company_name, @company_id, @url, @description,
            @location, @remote_type, @salary_min, @salary_max, @salary_currency, @salary_raw,
            @technologies, @seniority, @published_at, @fingerprint, @score, @score_breakdown,
            @decision, @status, @is_duplicate, @duplicate_of
          )`,
        )
        .run({
          external_id: raw.externalId,
          source: raw.source,
          title: raw.title,
          company_name: raw.companyName,
          company_id: companyId,
          url: raw.url,
          description: raw.description || null,
          location: raw.location || null,
          remote_type: raw.remoteType || null,
          salary_min: raw.salaryMin ?? null,
          salary_max: raw.salaryMax ?? null,
          salary_currency: raw.salaryCurrency || "USD",
          salary_raw: salaryRaw,
          technologies: JSON.stringify(raw.technologies || []),
          seniority: raw.seniority || null,
          published_at: raw.publishedAt || null,
          fingerprint: isDup ? `${fingerprint}-${raw.source}-${raw.externalId}` : fingerprint,
          score: breakdown.total,
          score_breakdown: JSON.stringify(breakdown),
          decision: isDup ? "discard" : decision,
          status: isDup ? "discarded" : "analyzed",
          is_duplicate: isDup ? 1 : 0,
          duplicate_of: dupOf,
        });
      jobId = Number(info.lastInsertRowid);
      if (!isDup) {
        fingerprintsSeen.set(fingerprint, jobId);
        jobsNew++;
        isNew = true;
        createAlert(
          "new_job",
          "Nueva vacante",
          `${raw.title} @ ${raw.companyName} — score ${breakdown.total}`,
          jobId,
          companyId,
        );
        if (breakdown.total >= 75) {
          createAlert(
            "high_score",
            "Match alto detectado",
            `${raw.title} @ ${raw.companyName} (${breakdown.total}) → ${decision}`,
            jobId,
            companyId,
          );
        }
      }
    }

    // Decision actions for non-duplicates
    const row = getJob(jobId);
    if (!row || row.is_duplicate) continue;

    if (decision === "discard") {
      db.prepare(
        `UPDATE jobs SET status = 'discarded', updated_at = datetime('now') WHERE id = ? AND status != 'applied'`,
      ).run(jobId);
      discarded++;
    } else if (decision === "pending_approval") {
      db.prepare(
        `UPDATE jobs SET status = 'analyzed', updated_at = datetime('now') WHERE id = ? AND status != 'applied'`,
      ).run(jobId);
      const hasApp = db
        .prepare("SELECT id FROM applications WHERE job_id = ?")
        .get(jobId);
      if (!hasApp) {
        db.prepare(
          `INSERT INTO applications (
            job_id, company_name, status, stage, probability, observations, last_interaction, cv_variant, cover_letter
          ) VALUES (?, ?, 'pending_approval', 'awaiting_approval', ?, ?, datetime('now'), ?, ?)`,
        ).run(
          jobId,
          raw.companyName,
          breakdown.total / 100,
          `Pendiente de aprobación (score ${breakdown.total})`,
          optimizeCvForJob(candidate, raw, breakdown),
          generateCoverLetter(candidate, raw, researchCompany(raw.companyName)),
        );
      }
      pending++;
    } else if (decision === "auto_apply") {
      const already = db
        .prepare(
          `SELECT status FROM applications WHERE job_id = ?`,
        )
        .get(jobId) as { status: string } | undefined;
      if (!already || already.status === "pending_approval" || already.status === "draft") {
        applyToJob(jobId, "auto");
        autoApplied++;
      }
    }

    if (isNew) {
      topNew.push({
        id: jobId,
        title: raw.title,
        company: raw.companyName,
        score: breakdown.total,
        decision,
      });
    }
  }

  // Detect emerging tech mentions
  const techFreq = new Map<string, number>();
  for (const j of jobs) {
    for (const t of j.technologies || []) {
      techFreq.set(t, (techFreq.get(t) || 0) + 1);
    }
  }
  for (const emerging of ["MCP", "Agentic AI", "LLM", "AI"]) {
    const c = techFreq.get(emerging) || 0;
    if (c >= 2) {
      createAlert(
        "emerging_tech",
        "Tecnología emergente en demanda",
        `${emerging} aparece en ${c} vacantes de este ciclo`,
      );
    }
  }

  // New companies vs known targets
  const newCompanies = new Set(
    jobs
      .map((j) => normalizeCompany(j.companyName))
      .filter((n) => n.length > 2),
  );
  if (newCompanies.size > 0) {
    createAlert(
      "new_company",
      "Empresas en este ciclo",
      `${newCompanies.size} empresas distintas analizadas`,
    );
  }

  topNew.sort((a, b) => b.score - a.score);

  db.prepare(
    `UPDATE search_runs SET
      finished_at = datetime('now'), sources_queried = ?, jobs_found = ?,
      jobs_new = ?, jobs_updated = ?, auto_applied = ?, pending = ?,
      discarded = ?, errors = ?, status = 'completed'
     WHERE id = ?`,
  ).run(
    JSON.stringify(sourcesQueried),
    jobs.length,
    jobsNew,
    jobsUpdated,
    autoApplied,
    pending,
    discarded,
    JSON.stringify(errors),
    runId,
  );

  logAgent("hunt_complete", {
    runId,
    jobsFound: jobs.length,
    jobsNew,
    autoApplied,
    pending,
    discarded,
  });

  return {
    runId,
    jobsFound: jobs.length,
    jobsNew,
    jobsUpdated,
    autoApplied,
    pending,
    discarded,
    errors,
    topNew: topNew.slice(0, 15),
    acceptedOfferExists: false,
  };
}
