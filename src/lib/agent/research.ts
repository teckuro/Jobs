import { TARGET_COMPANIES } from "../types";
import { normalizeCompany } from "../agent/utils";

export interface CompanyIntel {
  name: string;
  product: string;
  culture: string;
  tech_stack: string[];
  benefits: string;
  ceo: string;
  funding: string;
  glassdoor_rating: number | null;
  news_summary: string;
  stability_score: number;
  website?: string;
  careers_url?: string;
}

const INTEL: Record<string, Partial<CompanyIntel>> = {
  microsoft: {
    product: "Azure, GitHub, M365 y plataformas de developer tools",
    culture: "growth mindset, hybrid work, engineering at scale",
    tech_stack: ["TypeScript", "C#", "Azure", "Python", "React"],
    ceo: "Satya Nadella",
    funding: "Public (MSFT)",
    glassdoor_rating: 4.1,
    benefits: "Health, RSU, flexible work",
    stability_score: 98,
    news_summary: "Fuerte apuesta en AI Copilot y cloud.",
    website: "https://www.microsoft.com",
    careers_url: "https://careers.microsoft.com",
  },
  google: {
    product: "Search, Cloud, Android, AI (Gemini)",
    culture: "innovation, data-driven, hybrid",
    tech_stack: ["Python", "Go", "TypeScript", "GCP", "AI"],
    ceo: "Sundar Pichai",
    funding: "Public (GOOGL)",
    glassdoor_rating: 4.3,
    stability_score: 97,
    news_summary: "Competencia intensa en AI y cloud.",
    careers_url: "https://careers.google.com",
  },
  amazon: {
    product: "AWS, marketplace, Alexa",
    culture: "ownership, high bar, customer obsession",
    tech_stack: ["Java", "AWS", "TypeScript", "Python"],
    ceo: "Andy Jassy",
    funding: "Public (AMZN)",
    glassdoor_rating: 3.8,
    stability_score: 95,
    careers_url: "https://www.amazon.jobs",
  },
  "mercado libre": {
    product: "E-commerce y fintech LATAM (Mercado Pago)",
    culture: "alta escala, meritocracia, producto",
    tech_stack: ["Java", "Go", "React", "AWS"],
    ceo: "Marcos Galperin",
    funding: "Public (MELI)",
    glassdoor_rating: 4.0,
    stability_score: 92,
    news_summary: "Líder de commerce/fintech en LATAM.",
    careers_url: "https://careers-meli.mercadolibre.com/",
  },
  gitlab: {
    product: "DevSecOps platform",
    culture: "all-remote, handbook-first, async",
    tech_stack: ["Ruby", "Vue", "TypeScript", "Go", "PostgreSQL"],
    ceo: "Bill Staples",
    funding: "Public (GTLB)",
    glassdoor_rating: 4.2,
    stability_score: 88,
    news_summary: "Remote-first pioneer; AI features in DevOps.",
    careers_url: "https://about.gitlab.com/jobs/",
  },
  cloudflare: {
    product: "Edge network, security, Workers",
    culture: "fast iteration, customer empathy",
    tech_stack: ["Go", "Rust", "TypeScript", "Workers"],
    ceo: "Matthew Prince",
    funding: "Public (NET)",
    glassdoor_rating: 3.9,
    stability_score: 90,
    careers_url: "https://www.cloudflare.com/careers/jobs/",
  },
  vercel: {
    product: "Frontend cloud, Next.js, AI SDK",
    culture: "developer experience, speed, design quality",
    tech_stack: ["TypeScript", "React", "Next.js", "AI", "Edge"],
    ceo: "Guillermo Rauch",
    funding: "Series E / late-stage",
    glassdoor_rating: 4.0,
    stability_score: 82,
    news_summary: "AI Gateway, agentic workflows y DX.",
    careers_url: "https://vercel.com/careers",
  },
  supabase: {
    product: "Open source Firebase alternative (Postgres)",
    culture: "open source, remote, developer-first",
    tech_stack: ["PostgreSQL", "TypeScript", "React", "Elixir"],
    ceo: "Paul Copplestone",
    funding: "Series B+",
    glassdoor_rating: 4.4,
    stability_score: 80,
    news_summary: "Crecimiento fuerte en backend-as-a-service.",
    careers_url: "https://supabase.com/careers",
  },
  stripe: {
    product: "Payments infrastructure",
    culture: "rigor, writing culture, craft",
    tech_stack: ["Ruby", "Java", "Go", "TypeScript"],
    ceo: "Patrick Collison",
    funding: "Late-stage private / public trajectory",
    glassdoor_rating: 4.2,
    stability_score: 93,
    careers_url: "https://stripe.com/jobs",
  },
  shopify: {
    product: "Commerce platform",
    culture: "digital by design, remote",
    tech_stack: ["Ruby", "React", "TypeScript", "GraphQL"],
    ceo: "Tobi Lütke",
    funding: "Public (SHOP)",
    glassdoor_rating: 3.7,
    stability_score: 88,
    careers_url: "https://www.shopify.com/careers",
  },
  openai: {
    product: "ChatGPT, API, agents",
    culture: "research + product velocity",
    tech_stack: ["Python", "TypeScript", "AI", "LLM"],
    ceo: "Sam Altman",
    funding: "Highly capitalized",
    glassdoor_rating: 4.5,
    stability_score: 85,
    news_summary: "Carrera armamentística en modelos y agentes.",
    careers_url: "https://openai.com/careers",
  },
  anthropic: {
    product: "Claude, Constitutional AI",
    culture: "safety-first, high talent density",
    tech_stack: ["Python", "TypeScript", "AI", "MCP"],
    ceo: "Dario Amodei",
    funding: "Multi-billion raised",
    glassdoor_rating: 4.6,
    stability_score: 86,
    careers_url: "https://www.anthropic.com/careers",
  },
  buk: {
    product: "HR / payroll SaaS LATAM",
    culture: "producto LATAM, crecimiento rápido",
    tech_stack: ["Ruby", "React", "PostgreSQL"],
    funding: "Scale-up LATAM",
    glassdoor_rating: 4.0,
    stability_score: 78,
    careers_url: "https://www.buk.cl/trabaja-en-buk",
  },
  betterfly: {
    product: "Benefits & insurance wellness LATAM",
    culture: "purpose-driven, product",
    tech_stack: ["TypeScript", "React", "Node", "AWS"],
    funding: "Series C LATAM",
    glassdoor_rating: 3.9,
    stability_score: 75,
  },
  notco: {
    product: "Plant-based food powered by AI",
    culture: "science + product innovation",
    tech_stack: ["Python", "AI", "React"],
    funding: "Late-stage startup",
    glassdoor_rating: 3.8,
    stability_score: 72,
  },
  globant: {
    product: "Digital transformation consulting",
    culture: "delivery, squads, global clients",
    tech_stack: ["Angular", "React", "Java", "Cloud"],
    ceo: "Martín Migoya",
    funding: "Public (GLOB)",
    glassdoor_rating: 3.7,
    stability_score: 84,
  },
  canonical: {
    product: "Ubuntu, open source infrastructure",
    culture: "fully remote, engineering craft",
    tech_stack: ["Python", "Go", "Linux", "Kubernetes"],
    funding: "Private",
    glassdoor_rating: 3.6,
    stability_score: 85,
  },
  toptal: {
    product: "Elite freelance talent network",
    culture: "rigorous screening, remote freelancing",
    tech_stack: ["Various"],
    funding: "Private",
    glassdoor_rating: 3.5,
    stability_score: 80,
  },
  "x-team": {
    product: "Remote contractor teams for tech brands",
    culture: "remote lifestyle, community",
    tech_stack: ["JavaScript", "TypeScript", "React", "Angular"],
    glassdoor_rating: 4.1,
    stability_score: 78,
  },
};

export function researchCompany(companyName: string): CompanyIntel {
  const n = normalizeCompany(companyName);
  let match: Partial<CompanyIntel> | undefined;
  for (const [key, value] of Object.entries(INTEL)) {
    if (n.includes(key) || key.includes(n)) {
      match = value;
      break;
    }
  }

  const isTarget = TARGET_COMPANIES.some((c) => {
    const cn = normalizeCompany(c);
    return n.includes(cn) || cn.includes(n);
  });

  return {
    name: companyName,
    product: match?.product || `Productos y servicios de ${companyName}`,
    culture: match?.culture || "Cultura por investigar — validar en entrevistas",
    tech_stack: match?.tech_stack || [],
    benefits: match?.benefits || "Beneficios a confirmar",
    ceo: match?.ceo || "N/D",
    funding: match?.funding || "N/D",
    glassdoor_rating: match?.glassdoor_rating ?? null,
    news_summary:
      match?.news_summary ||
      (isTarget
        ? "Empresa en lista de objetivos prioritarios del candidato."
        : "Sin noticias cacheadas; revisar Glassdoor y funding antes de aceptar oferta."),
    stability_score: match?.stability_score ?? (isTarget ? 80 : 60),
    website: match?.website,
    careers_url: match?.careers_url,
  };
}
