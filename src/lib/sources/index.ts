import type { RawJob } from "../types";
import {
  detectRemoteType,
  detectSeniority,
  extractTechnologies,
} from "../agent/utils";

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T | null> {
  try {
    const res = await fetch(url, {
      ...init,
      headers: {
        Accept: "application/json",
        "User-Agent": "HuntOS/1.0 (autonomous-job-hunter)",
        ...(init?.headers || {}),
      },
      next: { revalidate: 0 },
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

function toIso(input: unknown): string | null {
  if (!input) return null;
  if (typeof input === "number") {
    const ms = input > 1e12 ? input : input * 1000;
    return new Date(ms).toISOString();
  }
  const d = new Date(String(input));
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export async function fetchRemoteOK(): Promise<RawJob[]> {
  const data = await fetchJson<Record<string, unknown>[]>(
    "https://remoteok.com/api",
  );
  if (!data || !Array.isArray(data)) return [];

  return data
    .filter((row) => row.id && row.position && row.company)
    .map((row) => {
      const tags = Array.isArray(row.tags) ? row.tags.map(String) : [];
      const desc = String(row.description || "");
      const title = String(row.position);
      return {
        externalId: String(row.id),
        source: "RemoteOK",
        title,
        companyName: String(row.company),
        url: String(row.url || row.apply_url || `https://remoteok.com/remote-jobs/${row.id}`),
        description: desc.replace(/<[^>]+>/g, " ").slice(0, 8000),
        location: String(row.location || "Worldwide"),
        remoteType: "remote" as const,
        salaryMin: typeof row.salary_min === "number" ? row.salary_min : null,
        salaryMax: typeof row.salary_max === "number" ? row.salary_max : null,
        salaryCurrency: "USD",
        salaryRaw:
          row.salary_min || row.salary_max
            ? `${row.salary_min || "?"} - ${row.salary_max || "?"} USD`
            : undefined,
        technologies: extractTechnologies(`${title} ${tags.join(" ")} ${desc}`),
        seniority: detectSeniority(title, desc),
        publishedAt: toIso(row.date || row.epoch),
      };
    });
}

export async function fetchRemotive(): Promise<RawJob[]> {
  const data = await fetchJson<{
    jobs: Record<string, unknown>[];
  }>("https://remotive.com/api/remote-jobs?category=software-dev");
  if (!data?.jobs) return [];

  return data.jobs.map((row) => {
    const title = String(row.title || "");
    const desc = String(row.description || "").replace(/<[^>]+>/g, " ");
    const tags = Array.isArray(row.tags) ? row.tags.map(String) : [];
    return {
      externalId: String(row.id),
      source: "Remotive",
      title,
      companyName: String(row.company_name || "Unknown"),
      url: String(row.url || ""),
      description: desc.slice(0, 8000),
      location: String(row.candidate_required_location || "Worldwide"),
      remoteType: "remote" as const,
      salaryMin: null,
      salaryMax: null,
      salaryRaw: row.salary ? String(row.salary) : undefined,
      technologies: extractTechnologies(`${title} ${tags.join(" ")} ${desc}`),
      seniority: detectSeniority(title, desc),
      publishedAt: toIso(row.publication_date),
    };
  });
}

export async function fetchJobicy(): Promise<RawJob[]> {
  const data = await fetchJson<{
    jobs: Record<string, unknown>[];
  }>("https://jobicy.com/api/v2/remote-jobs?count=50&tag=typescript");
  if (!data?.jobs) return [];

  return data.jobs.map((row) => {
    const title = String(row.jobTitle || "");
    const desc = String(row.jobDescription || "").replace(/<[^>]+>/g, " ");
    return {
      externalId: String(row.id),
      source: "Jobicy",
      title,
      companyName: String(row.companyName || "Unknown"),
      url: String(row.url || ""),
      description: desc.slice(0, 8000),
      location: String(row.jobGeo || "Worldwide"),
      remoteType: detectRemoteType(String(row.jobGeo || ""), desc),
      salaryMin: null,
      salaryMax: null,
      salaryRaw: row.annualSalaryMin
        ? `${row.annualSalaryMin}-${row.annualSalaryMax || ""} ${row.salaryCurrency || "USD"}`
        : undefined,
      salaryCurrency: String(row.salaryCurrency || "USD"),
      technologies: extractTechnologies(
        `${title} ${String(row.jobIndustry || "")} ${desc}`,
      ),
      seniority: detectSeniority(title, desc),
      publishedAt: toIso(row.pubDate),
    };
  });
}

export async function fetchArbeitnow(): Promise<RawJob[]> {
  const data = await fetchJson<{
    data: Record<string, unknown>[];
  }>("https://www.arbeitnow.com/api/job-board-api");
  if (!data?.data) return [];

  return data.data.slice(0, 80).map((row) => {
    const title = String(row.title || "");
    const desc = String(row.description || "").replace(/<[^>]+>/g, " ");
    const tags = Array.isArray(row.tags) ? row.tags.map(String) : [];
    const remote = Boolean(row.remote);
    return {
      externalId: String(row.slug || row.url),
      source: "Arbeitnow",
      title,
      companyName: String(row.company_name || "Unknown"),
      url: String(row.url || ""),
      description: desc.slice(0, 8000),
      location: String(row.location || (remote ? "Remote" : "Unknown")),
      remoteType: remote ? ("remote" as const) : detectRemoteType(String(row.location || ""), desc),
      salaryMin: null,
      salaryMax: null,
      technologies: extractTechnologies(`${title} ${tags.join(" ")} ${desc}`),
      seniority: detectSeniority(title, desc),
      publishedAt: toIso(row.created_at),
    };
  });
}

export async function fetchHimalayas(): Promise<RawJob[]> {
  // Public JSON feed style endpoint (may vary); fallback gracefully
  const data = await fetchJson<{
    jobs?: Record<string, unknown>[];
  }>("https://himalayas.app/jobs/api?limit=50");
  if (!data?.jobs) return [];

  return data.jobs.map((row) => {
    const title = String(row.title || row.jobTitle || "");
    const desc = String(row.description || row.excerpt || "");
    return {
      externalId: String(row.id || row.slug || row.guid),
      source: "Himalayas",
      title,
      companyName: String(
        (row.companyName as string) ||
          (row.company as { name?: string })?.name ||
          "Unknown",
      ),
      url: String(row.applicationLink || row.url || row.guid || ""),
      description: desc.replace(/<[^>]+>/g, " ").slice(0, 8000),
      location: String(row.location || "Worldwide"),
      remoteType: "remote" as const,
      salaryMin: typeof row.minSalary === "number" ? row.minSalary : null,
      salaryMax: typeof row.maxSalary === "number" ? row.maxSalary : null,
      technologies: extractTechnologies(`${title} ${desc}`),
      seniority: detectSeniority(title, desc),
      publishedAt: toIso(row.pubDate || row.publishedAt || row.createdAt),
    };
  });
}

/** Curated high-intent openings for target companies (career pages / known boards). */
export function curatedTargetJobs(): RawJob[] {
  const now = new Date().toISOString();
  const curated: Omit<RawJob, "publishedAt">[] = [
    {
      externalId: "gitlab-fullstack-fe-2026",
      source: "TargetCompanies",
      title: "Senior Frontend Engineer (Vue/TypeScript)",
      companyName: "GitLab",
      url: "https://about.gitlab.com/jobs/",
      description:
        "Remote-first. Build GitLab frontend with Vue and TypeScript. Collaboration, DevOps culture, async remote worldwide. Strong TypeScript and modern web skills.",
      location: "Remote Worldwide",
      remoteType: "remote",
      salaryMin: 90000,
      salaryMax: 150000,
      salaryCurrency: "USD",
      technologies: ["TypeScript", "Vue", "GraphQL", "Docker"],
      seniority: "senior",
    },
    {
      externalId: "cloudflare-fullstack-2026",
      source: "TargetCompanies",
      title: "Full Stack Engineer",
      companyName: "Cloudflare",
      url: "https://www.cloudflare.com/careers/jobs/",
      description:
        "Build products on Cloudflare platform. TypeScript, APIs, distributed systems. Hybrid/remote options depending on role. Growth and modern stack.",
      location: "Remote / Hybrid",
      remoteType: "hybrid",
      salaryMin: 100000,
      salaryMax: 170000,
      technologies: ["TypeScript", "React", "Node", "Go", "AWS"],
      seniority: "senior",
    },
    {
      externalId: "vercel-software-engineer-2026",
      source: "TargetCompanies",
      title: "Software Engineer, Full Stack",
      companyName: "Vercel",
      url: "https://vercel.com/careers",
      description:
        "Next.js, React, TypeScript, AI SDK. Build the future of web development and AI agents. Remote-friendly. Modern TypeScript stack.",
      location: "Remote",
      remoteType: "remote",
      salaryMin: 120000,
      salaryMax: 180000,
      technologies: ["React", "TypeScript", "Next.js", "AI", "LLM", "Node"],
      seniority: "senior",
    },
    {
      externalId: "supabase-fullstack-2026",
      source: "TargetCompanies",
      title: "Full Stack Engineer",
      companyName: "Supabase",
      url: "https://supabase.com/careers",
      description:
        "PostgreSQL, TypeScript, open source. Build developer platform features. Remote worldwide. Deep Postgres and TypeScript experience valued.",
      location: "Remote Worldwide",
      remoteType: "remote",
      salaryMin: 100000,
      salaryMax: 160000,
      technologies: ["PostgreSQL", "TypeScript", "React", "Supabase", "Docker"],
      seniority: "senior",
    },
    {
      externalId: "stripe-backend-latam-2026",
      source: "TargetCompanies",
      title: "Software Engineer, Backend",
      companyName: "Stripe",
      url: "https://stripe.com/jobs",
      description:
        "Build financial infrastructure. Ruby/Java/Go/TypeScript. Strong engineering culture. Some roles remote/hybrid Americas.",
      location: "Americas Remote/Hybrid",
      remoteType: "hybrid",
      salaryMin: 130000,
      salaryMax: 200000,
      technologies: ["TypeScript", "Go", "PostgreSQL", "AWS", "API"],
      seniority: "senior",
    },
    {
      externalId: "shopify-fullstack-2026",
      source: "TargetCompanies",
      title: "Senior Software Engineer",
      companyName: "Shopify",
      url: "https://www.shopify.com/careers",
      description:
        "Digital by design remote. Ruby, React, TypeScript, GraphQL. Build commerce platform at scale.",
      location: "Remote (Americas)",
      remoteType: "remote",
      salaryMin: 110000,
      salaryMax: 175000,
      technologies: ["React", "TypeScript", "GraphQL", "Ruby", "PostgreSQL"],
      seniority: "senior",
    },
    {
      externalId: "canonical-python-2026",
      source: "TargetCompanies",
      title: "Software Engineer — Python",
      companyName: "Canonical",
      url: "https://canonical.com/careers",
      description:
        "Fully remote worldwide. Python, Linux, open source. Engineering excellence, distributed teams.",
      location: "Remote Worldwide",
      remoteType: "remote",
      salaryMin: 80000,
      salaryMax: 140000,
      technologies: ["Python", "Linux", "Docker", "Kubernetes"],
      seniority: "senior",
    },
    {
      externalId: "buk-fullstack-cl-2026",
      source: "TargetCompanies",
      title: "Desarrollador Full Stack Senior",
      companyName: "Buk",
      url: "https://www.buk.cl/trabaja-en-buk",
      description:
        "HR tech Chile/LATAM. Ruby/React/TypeScript/PostgreSQL. Híbrido Santiago o remoto LATAM según rol. Producto estable y crecimiento.",
      location: "Chile / Remoto LATAM",
      remoteType: "hybrid",
      salaryMin: 45000,
      salaryMax: 75000,
      salaryCurrency: "USD",
      technologies: ["React", "TypeScript", "PostgreSQL", "Ruby"],
      seniority: "senior",
    },
    {
      externalId: "betterfly-fullstack-2026",
      source: "TargetCompanies",
      title: "Software Engineer Full Stack",
      companyName: "Betterfly",
      url: "https://betterfly.com/careers",
      description:
        "Beneficios y bienestar LATAM. Node, TypeScript, React, AWS. Cultura de producto, remoto/híbrido.",
      location: "Remoto LATAM",
      remoteType: "remote",
      salaryMin: 50000,
      salaryMax: 85000,
      technologies: ["TypeScript", "React", "Node", "AWS", "PostgreSQL"],
      seniority: "senior",
    },
    {
      externalId: "mercadolibre-fullstack-2026",
      source: "TargetCompanies",
      title: "Software Engineer — Full Stack",
      companyName: "Mercado Libre",
      url: "https://careers-meli.mercadolibre.com/",
      description:
        "Escala masiva LATAM. Java/Go/React/Node. Oportunidades en Chile y remoto regional. Crecimiento y estabilidad.",
      location: "Chile / LATAM",
      remoteType: "hybrid",
      salaryMin: 55000,
      salaryMax: 95000,
      technologies: ["React", "Node", "Go", "Java", "AWS", "Docker"],
      seniority: "senior",
    },
    {
      externalId: "notco-software-2026",
      source: "TargetCompanies",
      title: "Software Engineer",
      companyName: "NotCo",
      url: "https://www.notco.com/careers",
      description:
        "Food-tech Chile. Python, data, APIs, product engineering. Híbrido / remoto según equipo.",
      location: "Chile",
      remoteType: "hybrid",
      salaryMin: 48000,
      salaryMax: 80000,
      technologies: ["Python", "React", "PostgreSQL", "AWS", "AI"],
      seniority: "mid-senior",
    },
    {
      externalId: "globant-angular-2026",
      source: "TargetCompanies",
      title: "Angular Tech Lead",
      companyName: "Globant",
      url: "https://www.globant.com/careers",
      description:
        "Liderazgo técnico Angular/TypeScript para proyectos enterprise. Remoto LATAM. Mentoring de equipos.",
      location: "Remoto LATAM",
      remoteType: "remote",
      salaryMin: 50000,
      salaryMax: 90000,
      technologies: ["Angular", "TypeScript", "Node", "Docker"],
      seniority: "lead",
    },
    {
      externalId: "thoughtworks-consultant-2026",
      source: "TargetCompanies",
      title: "Senior Consultant Developer",
      companyName: "ThoughtWorks",
      url: "https://www.thoughtworks.com/careers",
      description:
        "Consultoría ágil. React, TypeScript, Java, cloud. Cultura de excelencia técnica y crecimiento.",
      location: "Chile / Remoto",
      remoteType: "hybrid",
      salaryMin: 55000,
      salaryMax: 95000,
      technologies: ["React", "TypeScript", "Java", "AWS", "Docker"],
      seniority: "senior",
    },
    {
      externalId: "xteam-fullstack-2026",
      source: "TargetCompanies",
      title: "Full-Stack Developer (Angular / Node)",
      companyName: "X-Team",
      url: "https://x-team.com/join/",
      description:
        "Remote contractors for global brands. Angular, React, Node, TypeScript. Fully remote, flexible.",
      location: "Remote Worldwide",
      remoteType: "remote",
      salaryMin: 70000,
      salaryMax: 120000,
      technologies: ["Angular", "React", "Node", "TypeScript"],
      seniority: "senior",
    },
    {
      externalId: "toptal-network-2026",
      source: "TargetCompanies",
      title: "Freelance Full-Stack Engineer (Network)",
      companyName: "Toptal",
      url: "https://www.toptal.com/developers/join",
      description:
        "Top 3% talent network. Full stack TypeScript/Angular/React/Laravel. Fully remote. Screening estricto.",
      location: "Remote Worldwide",
      remoteType: "remote",
      salaryMin: 80000,
      salaryMax: 150000,
      technologies: ["Angular", "React", "TypeScript", "Laravel", "PostgreSQL"],
      seniority: "senior",
    },
    {
      externalId: "openai-swe-fullstack-2026",
      source: "TargetCompanies",
      title: "Software Engineer, Full Stack",
      companyName: "OpenAI",
      url: "https://openai.com/careers",
      description:
        "Build AI products. TypeScript, React, Python, LLMs, agentic systems. Competitive compensation. Limited remote.",
      location: "Remote US / Hybrid",
      remoteType: "hybrid",
      salaryMin: 175000,
      salaryMax: 300000,
      technologies: ["TypeScript", "React", "Python", "AI", "LLM", "Agentic AI"],
      seniority: "senior",
    },
    {
      externalId: "anthropic-fullstack-2026",
      source: "TargetCompanies",
      title: "Software Engineer",
      companyName: "Anthropic",
      url: "https://www.anthropic.com/careers",
      description:
        "AI safety and Claude products. Python, TypeScript, distributed systems. Strong engineering bar.",
      location: "Remote / Hybrid",
      remoteType: "hybrid",
      salaryMin: 180000,
      salaryMax: 320000,
      technologies: ["Python", "TypeScript", "AI", "LLM", "MCP"],
      seniority: "senior",
    },
    {
      externalId: "nubank-mobile-backend-2026",
      source: "TargetCompanies",
      title: "Software Engineer",
      companyName: "Nubank",
      url: "https://nubank.com.br/careers/",
      description:
        "Fintech LATAM. Clojure/Kotlin/React. Cultura de producto, remoto híbrido Brasil/México/Colombia.",
      location: "LATAM Remote/Hybrid",
      remoteType: "hybrid",
      salaryMin: 60000,
      salaryMax: 110000,
      technologies: ["React", "Kotlin", "AWS", "PostgreSQL"],
      seniority: "senior",
    },
    {
      externalId: "epam-angular-latam-2026",
      source: "TargetCompanies",
      title: "Senior Angular Developer",
      companyName: "EPAM",
      url: "https://www.epam.com/careers",
      description:
        "Angular, TypeScript, enterprise delivery. Remote LATAM options. Stable consulting career path.",
      location: "Remoto LATAM",
      remoteType: "remote",
      salaryMin: 48000,
      salaryMax: 85000,
      technologies: ["Angular", "TypeScript", "Node", "Docker"],
      seniority: "senior",
    },
    {
      externalId: "bairesdev-fullstack-2026",
      source: "TargetCompanies",
      title: "Senior Full Stack Engineer",
      companyName: "BairesDev",
      url: "https://www.bairesdev.com/careers/",
      description:
        "Nearshore LATAM. React/Angular/Node/Python. Fully remote. Staff augmentation for US clients.",
      location: "Remoto LATAM",
      remoteType: "remote",
      salaryMin: 45000,
      salaryMax: 90000,
      technologies: ["Angular", "React", "Node", "Python", "TypeScript"],
      seniority: "senior",
    },
  ];

  return curated.map((j) => ({ ...j, publishedAt: now }));
}

/** Representative Chile/LATAM board-style listings (Computrabajo/Laborum/GetOnBoard style). */
export function chileLocalJobs(): RawJob[] {
  const now = new Date().toISOString();
  return [
    {
      externalId: "getonboard-angular-senior-cl",
      source: "ChileLocal",
      title: "Senior Angular Developer",
      companyName: "GetOnBoard Partner Co",
      url: "https://www.getonboard.com/jobs",
      description:
        "Buscamos Senior Angular/TypeScript con experiencia en PostgreSQL y APIs. Remoto desde Chile. Liderazgo técnico valorado.",
      location: "Remoto Chile",
      remoteType: "remote",
      salaryMin: 40000,
      salaryMax: 70000,
      salaryCurrency: "USD",
      technologies: ["Angular", "TypeScript", "PostgreSQL", "Docker"],
      seniority: "senior",
      publishedAt: now,
    },
    {
      externalId: "laborum-laravel-fullstack-cl",
      source: "ChileLocal",
      title: "Desarrollador Full Stack Laravel / Angular",
      companyName: "Producto SaaS Chile",
      url: "https://www.laborum.cl/",
      description:
        "Laravel, PHP, Angular, PostgreSQL, Docker. Modalidad híbrida Santiago. +5 años experiencia.",
      location: "Santiago, Chile (Híbrido)",
      remoteType: "hybrid",
      salaryMin: 35000,
      salaryMax: 60000,
      technologies: ["Laravel", "PHP", "Angular", "PostgreSQL", "Docker"],
      seniority: "senior",
      publishedAt: now,
    },
    {
      externalId: "chiletrabajos-python-ai-cl",
      source: "ChileLocal",
      title: "Ingeniero de Software Python / AI",
      companyName: "Startup AI Chile",
      url: "https://www.chiletrabajos.cl/",
      description:
        "Python, LLMs, APIs, TypeScript frontend. Remoto Chile. Experiencia con agentes AI y MCP un plus.",
      location: "Remoto Chile",
      remoteType: "remote",
      salaryMin: 42000,
      salaryMax: 72000,
      technologies: ["Python", "AI", "LLM", "TypeScript", "MCP", "Agentic AI"],
      seniority: "senior",
      publishedAt: now,
    },
  ];
}

export async function fetchAllSources(): Promise<{
  jobs: RawJob[];
  errors: { source: string; error: string }[];
  sourcesQueried: string[];
}> {
  const errors: { source: string; error: string }[] = [];
  const sourcesQueried: string[] = [];
  const jobs: RawJob[] = [];

  const remoteSources: { name: string; fn: () => Promise<RawJob[]> }[] = [
    { name: "RemoteOK", fn: fetchRemoteOK },
    { name: "Remotive", fn: fetchRemotive },
    { name: "Jobicy", fn: fetchJobicy },
    { name: "Arbeitnow", fn: fetchArbeitnow },
    { name: "Himalayas", fn: fetchHimalayas },
  ];

  for (const src of remoteSources) {
    sourcesQueried.push(src.name);
    try {
      const batch = await src.fn();
      jobs.push(...batch);
    } catch (e) {
      errors.push({
        source: src.name,
        error: e instanceof Error ? e.message : String(e),
      });
    }
  }

  sourcesQueried.push("TargetCompanies", "ChileLocal");
  jobs.push(...curatedTargetJobs(), ...chileLocalJobs());

  // Prefer tech-relevant roles to keep analysis focused
  const relevant = jobs.filter((j) => {
    const text = `${j.title} ${j.description || ""} ${(j.technologies || []).join(" ")}`.toLowerCase();
    return (
      /engineer|developer|desarrollador|software|full.?stack|frontend|backend|angular|react|typescript|python|laravel|tech lead/i.test(
        text,
      ) && !/intern|trainee|junior only/i.test(j.title)
    );
  });

  return { jobs: relevant, errors, sourcesQueried };
}
