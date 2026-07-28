import { PRIORITY_TECH, TARGET_COMPANIES } from "./types";

export const CANDIDATE_DEFAULT = {
  full_name: "Juan Huerta",
  email: "teckuro6@gmail.com",
  location: "Chile",
  languages: ["Español", "Inglés técnico"],
  years_experience: 6,
  leadership: true,
  preferred_remote: "remote",
  min_salary_usd: 65000,
  skills: [
    "Full Stack",
    "Angular",
    "TypeScript",
    "PostgreSQL",
    "Supabase",
    "Laravel",
    "PHP",
    "Python",
    "Docker",
    "Git",
    "Linux",
    "React",
    "Node.js",
    "REST APIs",
    "Team Leadership",
  ],
  target_technologies: [...PRIORITY_TECH],
  target_companies: [...TARGET_COMPANIES],
  keywords: [
    "Full Stack Developer",
    "Senior Software Engineer",
    "Angular",
    "TypeScript",
    "Laravel",
    "PostgreSQL",
    "Supabase",
    "Remote",
    "Tech Lead",
    "Python",
    "Docker",
  ],
  summary: `Full Stack Developer con más de 5 años de experiencia construyendo productos web con Angular, TypeScript, Laravel/PHP, PostgreSQL y Supabase. Experiencia liderando equipos técnicos, desplegando con Docker en entornos Linux, y entregando sistemas escalables de punta a punta. Busco roles remotos o híbridos con tecnologías modernas (React/Node, cloud, AI) en empresas estables con crecimiento profesional.`,
  cv_base: `# Juan Huerta
Full Stack Developer | Tech Lead | Chile | Remoto

## Resumen
Full Stack Developer con +5 años de experiencia en Angular, TypeScript, Laravel, PHP, PostgreSQL y Supabase. Liderazgo de equipos, arquitectura de aplicaciones y entrega end-to-end. Inglés técnico.

## Experiencia
### Full Stack / Tech Lead — +5 años
- Diseño e implementación de aplicaciones web full stack (Angular/TypeScript + Laravel/PHP + PostgreSQL)
- Integración con Supabase, APIs REST, autenticación y bases de datos relacionales
- Liderazgo de equipos de desarrollo: mentoring, code review, planificación
- Contenerización con Docker, flujos Git, entornos Linux
- Automatización, mejores prácticas y mejora continua

## Stack
Angular · TypeScript · React · Node.js · Laravel · PHP · Python · PostgreSQL · Supabase · Docker · Git · Linux · AWS/Azure (familiar)

## Idiomas
Español (nativo) · Inglés técnico (lectura/escritura profesional)

## Preferencias
Remoto / Híbrido · Roles Senior / Lead · Productos con stack moderno · LATAM o global remote`,
};

export const SCORE_THRESHOLDS = {
  autoApply: 90,
  pendingApproval: 75,
} as const;

export const FRESHNESS_WINDOWS_HOURS = [24, 48, 168] as const;
