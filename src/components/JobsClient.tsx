"use client";

import { useMemo, useState } from "react";
import type { JobRow } from "@/lib/types";
import { cn, decisionLabel, formatSalary, scoreTone } from "@/lib/utils";

export function JobsClient({ initialJobs }: { initialJobs: JobRow[] }) {
  const [jobs] = useState(initialJobs);
  const [filter, setFilter] = useState<"all" | "auto_apply" | "pending_approval" | "discard">("all");
  const [selected, setSelected] = useState<JobRow | null>(null);

  const visible = useMemo(
    () => (filter === "all" ? jobs : jobs.filter((j) => j.decision === filter)),
    [jobs, filter],
  );

  return (
    <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
      <section className="panel rounded-2xl p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h1 className="display text-2xl font-semibold">Vacantes analizadas</h1>
          <div className="flex flex-wrap gap-2">
            {(
              [
                ["all", "Todas"],
                ["auto_apply", "Auto"],
                ["pending_approval", "Pendientes"],
                ["discard", "Descartadas"],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                onClick={() => setFilter(k)}
                className={cn(
                  "rounded-md px-3 py-1.5 text-xs font-semibold",
                  filter === k
                    ? "bg-[var(--ink)] text-white"
                    : "bg-white/70 ring-1 ring-[var(--line)]",
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="max-h-[70vh] space-y-2 overflow-auto pr-1">
          {visible.map((job) => (
            <button
              key={job.id}
              onClick={() => setSelected(job)}
              className={cn(
                "w-full rounded-xl border border-transparent bg-white/60 p-3 text-left transition hover:border-[var(--line)] hover:bg-white",
                selected?.id === job.id && "border-[var(--sea)] bg-white",
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">{job.title}</p>
                  <p className="text-sm text-[var(--ink-soft)]">
                    {job.company_name} · {job.source} · {job.remote_type || "?"}
                  </p>
                </div>
                <span
                  className={cn(
                    "display text-2xl font-semibold tabular-nums",
                    `score-${scoreTone(job.score)}`,
                  )}
                >
                  {job.score ?? "—"}
                </span>
              </div>
            </button>
          ))}
          {!visible.length ? (
            <p className="text-sm text-[var(--ink-soft)]">
              Sin vacantes. Ejecuta un ciclo desde el Dashboard.
            </p>
          ) : null}
        </div>
      </section>

      <aside className="panel rounded-2xl p-5">
        {selected ? (
          <JobDetail job={selected} />
        ) : (
          <p className="text-sm text-[var(--ink-soft)]">Selecciona una vacante.</p>
        )}
      </aside>
    </div>
  );
}

function JobDetail({ job }: { job: JobRow }) {
  const breakdown = (() => {
    try {
      return JSON.parse(job.score_breakdown || "{}");
    } catch {
      return {};
    }
  })();
  const techs = (() => {
    try {
      return JSON.parse(job.technologies || "[]") as string[];
    } catch {
      return [];
    }
  })();

  return (
    <div className="space-y-4">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--sea)]">
          {decisionLabel(job.decision)}
        </p>
        <h2 className="display mt-1 text-2xl font-semibold">{job.title}</h2>
        <p className="text-[var(--ink-soft)]">
          {job.company_name} · {job.location || "N/D"}
        </p>
      </div>
      <dl className="grid grid-cols-2 gap-3 text-sm">
        <div>
          <dt className="text-[var(--ink-soft)]">Salario</dt>
          <dd>{formatSalary(job.salary_min, job.salary_max, job.salary_currency || "USD")}</dd>
        </div>
        <div>
          <dt className="text-[var(--ink-soft)]">Seniority</dt>
          <dd>{job.seniority || "—"}</dd>
        </div>
        <div>
          <dt className="text-[var(--ink-soft)]">Publicada</dt>
          <dd>{job.published_at || "—"}</dd>
        </div>
        <div>
          <dt className="text-[var(--ink-soft)]">Estado</dt>
          <dd>{job.status}</dd>
        </div>
      </dl>
      <div className="flex flex-wrap gap-2">
        {techs.map((t) => (
          <span key={t} className="rounded-md bg-white px-2 py-1 text-xs ring-1 ring-[var(--line)]">
            {t}
          </span>
        ))}
      </div>
      {breakdown.reasons?.length ? (
        <ul className="list-disc space-y-1 pl-5 text-sm text-[var(--ink-soft)]">
          {breakdown.reasons.map((r: string) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
      ) : null}
      <div className="grid grid-cols-2 gap-2 text-xs">
        {Object.entries(breakdown)
          .filter(([k]) => k !== "reasons" && k !== "total")
          .map(([k, v]) => (
            <div key={k} className="rounded-lg bg-white/70 px-2 py-1.5">
              <span className="text-[var(--ink-soft)]">{k}</span>
              <span className="float-right font-semibold tabular-nums">{String(v)}</span>
            </div>
          ))}
      </div>
      <a
        href={job.url}
        target="_blank"
        rel="noreferrer"
        className="inline-flex rounded-lg bg-[var(--copper)] px-4 py-2 text-sm font-semibold text-white"
      >
        Abrir oferta
      </a>
      {job.description ? (
        <p className="max-h-48 overflow-auto whitespace-pre-wrap text-xs leading-relaxed text-[var(--ink-soft)]">
          {job.description.slice(0, 2500)}
        </p>
      ) : null}
    </div>
  );
}
