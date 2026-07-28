import type { Candidate, RawJob, ScoreBreakdown } from "../types";
import { extractTechnologies, parseJsonArray } from "../agent/utils";

export function optimizeCvForJob(
  candidate: Candidate,
  job: RawJob,
  breakdown: ScoreBreakdown,
): string {
  const base = candidate.cv_base || "";
  const skills = parseJsonArray(candidate.skills);
  const jobTechs =
    job.technologies && job.technologies.length
      ? job.technologies
      : extractTechnologies(`${job.title} ${job.description || ""}`);

  const prioritized = [
    ...jobTechs.filter((t) =>
      skills.some((s) => s.toLowerCase().includes(t.toLowerCase()) || t.toLowerCase().includes(s.toLowerCase())),
    ),
    ...jobTechs,
    ...skills,
  ];
  const uniqueSkills = [...new Set(prioritized)].slice(0, 18);

  const keywords = [
    job.title,
    ...jobTechs.slice(0, 8),
    job.remoteType === "remote" ? "Remote" : "",
    "Full Stack",
    "TypeScript",
    candidate.years_experience >= 5 ? "Senior" : "",
    candidate.leadership ? "Tech Lead" : "",
  ].filter(Boolean);

  const tailoredSummary = [
    `Candidato para: ${job.title} en ${job.companyName}.`,
    candidate.summary || "",
    jobTechs.length
      ? `Enfoque prioritario en: ${jobTechs.slice(0, 6).join(", ")}.`
      : "",
    breakdown.reasons.length ? `Fortalezas vs rol: ${breakdown.reasons.join("; ")}.` : "",
  ]
    .filter(Boolean)
    .join(" ");

  return `# ${candidate.full_name}
## CV optimizado ATS — ${job.companyName}
**Rol objetivo:** ${job.title}
**Ubicación candidata:** ${candidate.location} | Preferencia: ${candidate.preferred_remote}
**Keywords ATS:** ${keywords.join(" · ")}

### Resumen profesional (tailored)
${tailoredSummary}

### Skills priorizadas para esta vacante
${uniqueSkills.map((s) => `- ${s}`).join("\n")}

### Experiencia (énfasis alineado)
- Full Stack / liderazgo con +${candidate.years_experience} años
- Entrega end-to-end con stack moderno y foco en ${jobTechs.slice(0, 4).join(", ") || "web apps"}
- PostgreSQL / Supabase / APIs / Docker / Git / Linux
- Experiencia liderando equipos, code review y mentoring
- Comunicación en español e inglés técnico

### Ajuste cultural / remoto
- Modalidad detectada en oferta: ${job.remoteType || "unknown"}
- Match remoto score: ${breakdown.remote}/100
- Match técnico: ${breakdown.technical}/100 | Score global: ${breakdown.total}/100

### Base CV
${base}
`;
}

export function generateCoverLetter(
  candidate: Candidate,
  job: RawJob,
  companyIntel: {
    product?: string;
    culture?: string;
    tech_stack?: string[];
    news_summary?: string;
  },
): string {
  const techs =
    job.technologies?.slice(0, 5).join(", ") ||
    "TypeScript, Angular/React y PostgreSQL";
  const product =
    companyIntel.product ||
    `los productos y la plataforma de ${job.companyName}`;
  const culture =
    companyIntel.culture ||
    "excelencia técnica, ownership y colaboración remota";

  const hooks = [
    `He seguido de cerca cómo ${job.companyName} construye ${product}, y el rol de ${job.title} encaja con mi trayectoria full stack y de liderazgo.`,
    `Mi experiencia liderando equipos con ${techs} me permite aportar impacto inmediato en ${job.companyName}.`,
    `Busco un siguiente paso remoto/híbrido donde combinar Angular/TypeScript, backends sólidos y cultura de producto — exactamente lo que veo en ${job.companyName}.`,
  ];
  const hook = hooks[Math.abs(hash(job.companyName + job.title)) % hooks.length];

  return `Estimado equipo de ${job.companyName},

${hook}

Soy ${candidate.full_name}, Full Stack Developer con +${candidate.years_experience} años de experiencia (Angular, TypeScript, Laravel/PHP, PostgreSQL, Supabase, Python, Docker) y experiencia liderando equipos desde Chile. Trabajo con inglés técnico y busco roles remotos o híbridos con tecnologías modernas.

En este rol de **${job.title}** puedo aportar:
- Entrega end-to-end y criterio de arquitectura en ${techs}
- Liderazgo técnico práctico: mentoring, calidad y ritmo sostenible
- Familiaridad con entornos cloud/DevOps (Docker, Git, Linux) y bases de datos relacionales
- Mentalidad de producto alineada con ${culture}

${companyIntel.news_summary ? `Me interesa especialmente el momento actual de la empresa: ${companyIntel.news_summary}` : `Me motiva la oportunidad de crecer con un equipo estable y ambicioso técnicamente.`}

Quedo disponible para conversar y adaptar mi experiencia a sus prioridades.

Saludos cordiales,
${candidate.full_name}
${candidate.email || ""}
${candidate.location}
`;
}

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return h;
}
