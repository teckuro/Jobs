"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import type { DashboardStats } from "@/lib/types";
import { cn, formatSalary } from "@/lib/utils";

function Stat({
  label,
  value,
  hint,
  className,
}: {
  label: string;
  value: string | number;
  hint?: string;
  className?: string;
}) {
  return (
    <div className={cn("panel rounded-2xl p-4", className)}>
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--ink-soft)]">
        {label}
      </p>
      <p className="display mt-2 text-3xl font-semibold tabular-nums">{value}</p>
      {hint ? <p className="mt-1 text-xs text-[var(--ink-soft)]">{hint}</p> : null}
    </div>
  );
}

export function DashboardClient({
  initialStats,
}: {
  initialStats: DashboardStats;
}) {
  const [stats, setStats] = useState<DashboardStats>(initialStats);
  const [huntMsg, setHuntMsg] = useState<string>("");
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>("");

  async function load() {
    const res = await fetch("/api/dashboard", { cache: "no-store" });
    if (!res.ok) throw new Error("No se pudo cargar el dashboard");
    setStats(await res.json());
  }

  function runHunt() {
    setHuntMsg("");
    setError("");
    startTransition(async () => {
      try {
        const res = await fetch("/api/agent/hunt", { method: "POST" });
        const data = await res.json();
        if (data.acceptedOfferExists) {
          setHuntMsg("Misión completa: ya existe una oferta aceptada. Búsqueda en pausa.");
        } else {
          setHuntMsg(
            `Ciclo OK — encontradas ${data.jobsFound}, nuevas ${data.jobsNew}, auto ${data.autoApplied}, pendientes ${data.pending}, descartadas ${data.discarded}.`,
          );
        }
        await load();
      } catch (e) {
        setError(String(e));
      }
    });
  }

  return (
    <div className="space-y-8">
      <section className="anim-rise panel relative overflow-hidden rounded-3xl p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-[var(--sea)]/15 blur-2xl" />
        <div className="pointer-events-none absolute bottom-0 left-1/3 h-28 w-28 rounded-full bg-[var(--copper)]/20 blur-2xl anim-pulse" />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <h1 className="display text-3xl font-semibold sm:text-4xl">
              {stats?.acceptedOffer
                ? "Oferta aceptada — sistema en modo monitoreo"
                : "En búsqueda continua hasta cerrar oferta"}
            </h1>
            <p className="mt-3 text-[var(--ink-soft)]">
              Prioriza salario, remoto, stack moderno y estabilidad. Score &gt; 90 aplica solo;
              75–90 pide tu aprobación; &lt; 75 se descarta.
            </p>
          </div>
          <button
            onClick={runHunt}
            disabled={pending || !!stats?.acceptedOffer}
            className="rounded-xl bg-[var(--sea)] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[var(--sea-deep)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {pending ? "Ejecutando ciclo…" : "Ejecutar ciclo de búsqueda"}
          </button>
        </div>
        {huntMsg ? (
          <p className="relative mt-4 rounded-xl bg-white/70 px-4 py-3 text-sm text-[var(--sea-deep)]">
            {huntMsg}
          </p>
        ) : null}
        {error ? (
          <p className="relative mt-4 rounded-xl bg-[#f8e8e8] px-4 py-3 text-sm text-[var(--bad)]">
            {error}
          </p>
        ) : null}
      </section>

      <section className="anim-rise-delay-1 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Vacantes" value={stats?.jobsFound ?? 0} />
        <Stat label="Aplicadas" value={stats?.jobsApplied ?? 0} />
        <Stat label="Entrevistas" value={stats?.interviews ?? 0} />
        <Stat label="Pendientes" value={stats?.pending ?? 0} hint="Score 75–90" />
        <Stat label="Rechazos" value={stats?.rejections ?? 0} />
        <Stat label="Score promedio" value={stats?.avgScore ?? 0} />
        <Stat
          label="Salario promedio"
          value={stats?.avgSalary ? formatSalary(stats.avgSalary, stats.avgSalary) : "—"}
        />
        <Stat
          label="Tasa de respuesta"
          value={`${Math.round((stats?.responseRate || 0) * 100)}%`}
        />
      </section>

      <section className="anim-rise-delay-2 grid gap-4 lg:grid-cols-3">
        <div className="panel rounded-2xl p-5 lg:col-span-1">
          <h2 className="display text-xl font-semibold">Top empresas</h2>
          <ul className="mt-4 space-y-2">
            {(stats?.topCompanies || []).map((c) => (
              <li key={c.name} className="flex justify-between text-sm">
                <span>{c.name}</span>
                <span className="tabular-nums text-[var(--ink-soft)]">{c.count}</span>
              </li>
            ))}
            {!stats?.topCompanies?.length ? (
              <li className="text-sm text-[var(--ink-soft)]">Sin datos — ejecuta un ciclo.</li>
            ) : null}
          </ul>
        </div>
        <div className="panel rounded-2xl p-5 lg:col-span-1">
          <h2 className="display text-xl font-semibold">Top tecnologías</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {(stats?.topTechnologies || []).map((t) => (
              <span
                key={t.name}
                className="rounded-md bg-white/80 px-2.5 py-1 text-xs font-medium text-[var(--ink)] ring-1 ring-[var(--line)]"
              >
                {t.name} · {t.count}
              </span>
            ))}
            {!stats?.topTechnologies?.length ? (
              <p className="text-sm text-[var(--ink-soft)]">Sin datos aún.</p>
            ) : null}
          </div>
        </div>
        <div className="panel rounded-2xl p-5 lg:col-span-1">
          <h2 className="display text-xl font-semibold">Último ciclo</h2>
          {stats?.lastSearch ? (
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-[var(--ink-soft)]">Estado</dt>
                <dd>{stats.lastSearch.status}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-[var(--ink-soft)]">Nuevas</dt>
                <dd>{stats.lastSearch.jobs_new}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-[var(--ink-soft)]">Auto</dt>
                <dd>{stats.lastSearch.auto_applied}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-[var(--ink-soft)]">Pendientes</dt>
                <dd>{stats.lastSearch.pending}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-[var(--ink-soft)]">Inicio</dt>
                <dd className="text-right">{stats.lastSearch.started_at}</dd>
              </div>
            </dl>
          ) : (
            <p className="mt-4 text-sm text-[var(--ink-soft)]">Aún no hay ciclos.</p>
          )}
          <div className="mt-5 flex gap-2">
            <Link
              href="/pending"
              className="rounded-lg bg-[var(--ink)] px-3 py-2 text-xs font-semibold text-white"
            >
              Ver aprobaciones
            </Link>
            <Link
              href="/jobs"
              className="rounded-lg bg-white/80 px-3 py-2 text-xs font-semibold ring-1 ring-[var(--line)]"
            >
              Ver vacantes
            </Link>
          </div>
        </div>
      </section>

      <section className="panel rounded-2xl p-5">
        <h2 className="display text-xl font-semibold">Alertas</h2>
        <ul className="mt-4 divide-y divide-[var(--line)]">
          {(stats?.recentAlerts || []).map((a) => (
            <li key={a.id} className="flex flex-col gap-1 py-3 sm:flex-row sm:justify-between">
              <div>
                <p className="text-sm font-semibold">{a.title}</p>
                <p className="text-sm text-[var(--ink-soft)]">{a.message}</p>
              </div>
              <p className="shrink-0 text-xs uppercase tracking-wide text-[var(--ink-soft)]">
                {a.type}
              </p>
            </li>
          ))}
          {!stats?.recentAlerts?.length ? (
            <li className="py-3 text-sm text-[var(--ink-soft)]">Sin alertas.</li>
          ) : null}
        </ul>
      </section>
    </div>
  );
}
