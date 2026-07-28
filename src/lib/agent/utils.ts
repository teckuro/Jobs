import crypto from "crypto";
import type { RawJob } from "../types";

export function normalizeCompany(name: string): string {
  return name
    .toLowerCase()
    .replace(/\b(inc|llc|ltd|sa|spa|corp|corporation|company|co)\b\.?/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

export function normalizeTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/\b(sr|senior|jr|junior|mid|ii|iii|iv)\b\.?/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

export function jobFingerprint(job: RawJob): string {
  const key = [
    normalizeCompany(job.companyName),
    normalizeTitle(job.title),
    (job.location || "remote").toLowerCase().slice(0, 40),
  ].join("|");
  return crypto.createHash("sha256").update(key).digest("hex").slice(0, 32);
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function parseJsonArray(value: string | null | undefined): string[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export function extractTechnologies(text: string): string[] {
  const catalog = [
    "Angular",
    "React",
    "Vue",
    "Next.js",
    "Node",
    "Node.js",
    "TypeScript",
    "JavaScript",
    "Python",
    "Go",
    "Golang",
    "PHP",
    "Laravel",
    "PostgreSQL",
    "Postgres",
    "MySQL",
    "MongoDB",
    "Supabase",
    "Docker",
    "Kubernetes",
    "K8s",
    "AWS",
    "Azure",
    "GCP",
    "GraphQL",
    "REST",
    "AI",
    "LLM",
    "OpenAI",
    "MCP",
    "Agentic",
    "Redis",
    "NestJS",
    "Django",
    "FastAPI",
    "Spring",
    "Java",
    "Kotlin",
    "Swift",
    "Flutter",
    "Tailwind",
    "Prisma",
    "Terraform",
    "CI/CD",
  ];

  const lower = text.toLowerCase();
  const found = new Set<string>();
  for (const tech of catalog) {
    const needle = tech.toLowerCase();
    if (lower.includes(needle)) found.add(tech === "Postgres" ? "PostgreSQL" : tech);
  }
  return [...found];
}

export function detectSeniority(title: string, description = ""): string {
  const text = `${title} ${description}`.toLowerCase();
  if (/\b(principal|staff|architect|director|head of)\b/.test(text)) return "principal";
  if (/\b(lead|tech lead|team lead|engineering manager)\b/.test(text)) return "lead";
  if (/\b(senior|sr\.?|ssr)\b/.test(text)) return "senior";
  if (/\b(junior|jr\.?|intern|trainee|entry)\b/.test(text)) return "junior";
  if (/\b(mid|intermediate)\b/.test(text)) return "mid";
  return "mid-senior";
}

export function detectRemoteType(
  location?: string,
  description?: string,
): "remote" | "hybrid" | "onsite" | "unknown" {
  const text = `${location || ""} ${description || ""}`.toLowerCase();
  if (/\b(fully remote|100% remote|remote worldwide|work from anywhere|remoto total)\b/.test(text))
    return "remote";
  if (/\bhybrid|híbrido|hibrido\b/.test(text)) return "hybrid";
  if (/\bremote|remoto|wfh|work from home\b/.test(text)) return "remote";
  if (/\bonsite|on-site|presencial|office only\b/.test(text)) return "onsite";
  if (!location || /worldwide|anywhere|global/i.test(location)) return "remote";
  return "unknown";
}

export function hoursSince(dateStr?: string | null): number | null {
  if (!dateStr) return null;
  const ts = Date.parse(dateStr);
  if (Number.isNaN(ts)) return null;
  return (Date.now() - ts) / (1000 * 60 * 60);
}
