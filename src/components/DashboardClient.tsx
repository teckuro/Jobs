"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import type { DashboardStats } from "@/lib/types";
import { cn, formatSalary } from "@/lib/utils";

type Stats = DashboardStats & {
  system?: {
    supabaseConfigured: boolean;
    huntingEnabled: boolean;
    environment: string;
  };
};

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
  bootError,
}: {
  initialStats: Stats;
  bootError?: string;
}) {
  const [stats, setStats] = useState<Stats>(initialStats);
  const [huntMsg, setHuntMsg] = useState<string>("");
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>(bootError || "");

  const supabaseOk = stats.system?.supabaseConfigured ?? false;
  const huntingOn = stats.system?.huntingEnabled ?? false;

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
        if (data.disabled) {
          setHuntMsg(data.message || "Búsqueda desactivada.");
        } else {
          setHuntMsg(
            `Ciclo OK — encontradas ${data.jobsFound}, nuevas ${data.jobsNew}, auto ${data.autoApplied}.`,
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
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-[var(--sea)]">
              {supabaseOk ? "Producción · setup" : "Setup requerido"} ·{" "}
              {stats.system?.environment || "local"}
            </p>
            <h1 className="display text-3xl font-semibold sm:text-4xl">
              {supabaseOk
                ? "HuntOS listo en infraestructura — búsqueda pausada"
                : "Conecta Supabase para poner HuntOS en producción"}
            </h1>
            <p className="mt-3 text-[var(--ink-soft)]">
              No se buscan empleos todavía. Primero: schema en Supabase, variables en Vercel,
              validar health. Hunting solo con <code>HUNTING_ENABLED=true</code>.
            </p>
          </div>
          <button
            onClick={runHunt}
            disabled={pending || !huntingOn}
            className="rounded-xl bg-[var(--sea)] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[var(--sea-deep)] disabled:cursor-not-allowed disabled:opacity-45"
          >
            {huntingOn
              ? pending
                ? "Ejecutando…"
                : "Ejecutar ciclo"
              : "Búsqueda desactivada"}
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

      <section className="anim-rise-delay-1 panel rounded-2xl p-5">
        <h2 className="display text-xl font-semibold">Checklist productivo</h2>
        <ul className="mt-4 space-y-2 text-sm">
          <li className="flex justify-between gap-3 rounded-xl bg-white/70 px-3 py-2">
            <span>Supabase URL + Service Role en Vercel</span>
            <span className={supabaseOk ? "text-[var(--ok)]" : "text-[var(--warn)]"}>
              {supabaseOk ? "OK" : "Pendiente"}
            </span>
          </li>
          <li className="flex justify-between gap-3 rounded-xl bg-white/70 px-3 py-2">
            <span>Migración SQL (`supabase/migrations/...`)</span>
            <span className="text-[var(--ink-soft)]">Aplicar en SQL Editor</span>
          </li>
          <li className="flex justify-between gap-3 rounded-xl bg-white/70 px-3 py-2">
            <span>Hunting desactivado</span>
            <span className={!huntingOn ? "text-[var(--ok)]" : "text-[var(--warn)]"}>
              {!huntingOn ? "OFF (correcto)" : "ON"}
            </span>
          </li>
          <li className="flex justify-between gap-3 rounded-xl bg-white/70 px-3 py-2">
            <span>Health check</span>
            <Link href="/api/health" className="text-[var(--sea)] underline">
              /api/health
            </Link>
          </li>
        </ul>
      </section>

      <section className="anim-rise-delay-1 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Vacantes" value={stats.jobsFound} />
        <Stat label="Aplicadas" value={stats.jobsApplied} />
        <Stat label="Entrevistas" value={stats.interviews} />
        <Stat label="Pendientes" value={stats.pending} hint="Score 75–90" />
        <Stat label="Rechazos" value={stats.rejections} />
        <Stat label="Score promedio" value={stats.avgScore} />
        <Stat
          label="Salario promedio"
          value={stats.avgSalary ? formatSalary(stats.avgSalary, stats.avgSalary) : "—"}
        />
        <Stat
          label="Tasa de respuesta"
          value={`${Math.round((stats.responseRate || 0) * 100)}%`}
        />
      </section>

      <section className="anim-rise-delay-2 grid gap-4 lg:grid-cols-3">
        <div className="panel rounded-2xl p-5">
          <h2 className="display text-xl font-semibold">Top empresas</h2>
          <ul className="mt-4 space-y-2">
            {(stats.topCompanies || []).map((c) => (
              <li key={c.name} className="flex justify-between text-sm">
                <span>{c.name}</span>
                <span className="tabular-nums text-[var(--ink-soft)]">{c.count}</span>
              </li>
            ))}
            {!stats.topCompanies?.length ? (
              <li className="text-sm text-[var(--ink-soft)]">Sin datos — hunting off.</li>
            ) : null}
          </ul>
        </div>
        <div className="panel rounded-2xl p-5">
          <h2 className="display text-xl font-semibold">Top tecnologías</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {(stats.topTechnologies || []).map((t) => (
              <span
                key={t.name}
                className="rounded-md bg-white/80 px-2.5 py-1 text-xs font-medium ring-1 ring-[var(--line)]"
              >
                {t.name} · {t.count}
              </span>
            ))}
            {!stats.topTechnologies?.length ? (
              <p className="text-sm text-[var(--ink-soft)]">Sin datos aún.</p>
            ) : null}
          </div>
        </div>
        <div className="panel rounded-2xl p-5">
          <h2 className="display text-xl font-semibold">Estado</h2>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-[var(--ink-soft)]">Supabase</dt>
              <dd>{supabaseOk ? "conectado" : "falta config"}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-[var(--ink-soft)]">Hunting</dt>
              <dd>{huntingOn ? "ON" : "OFF"}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-[var(--ink-soft)]">Perfil</dt>
              <dd>
                <Link href="/profile" className="underline">
                  editar
                </Link>
              </dd>
            </div>
          </dl>
        </div>
      </section>
    </div>
  );
}
