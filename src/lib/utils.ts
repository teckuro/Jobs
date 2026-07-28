import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatSalary(min?: number | null, max?: number | null, currency = "USD") {
  if (min == null && max == null) return "No informado";
  const fmt = (n: number) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(n);
  if (min != null && max != null) return `${fmt(min)} – ${fmt(max)}`;
  return fmt((min ?? max)!);
}

export function decisionLabel(d?: string | null) {
  switch (d) {
    case "auto_apply":
      return "Auto-aplicar";
    case "pending_approval":
      return "Pendiente";
    case "discard":
      return "Descartar";
    default:
      return d || "—";
  }
}

export function scoreTone(score?: number | null) {
  if (score == null) return "muted";
  if (score > 90) return "excellent";
  if (score >= 75) return "good";
  return "low";
}
