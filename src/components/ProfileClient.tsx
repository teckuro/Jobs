"use client";

import { useState, useTransition } from "react";
import type { Candidate } from "@/lib/types";

const inputClass =
  "w-full rounded-xl border border-[var(--line)] bg-white/85 px-3 py-2.5 font-[inherit]";

export function ProfileClient({
  initialProfile,
  readOnly = false,
}: {
  initialProfile: Candidate;
  readOnly?: boolean;
}) {
  const [profile, setProfile] = useState(initialProfile);
  const [pending, startTransition] = useTransition();
  const [msg, setMsg] = useState("");

  function save() {
    if (readOnly) {
      setMsg("Conecta Supabase para guardar el perfil.");
      return;
    }
    startTransition(async () => {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...profile,
          skills: JSON.parse(profile.skills || "[]"),
          languages: JSON.parse(profile.languages || "[]"),
          keywords: JSON.parse(profile.keywords || "[]"),
          target_companies: JSON.parse(profile.target_companies || "[]"),
          target_technologies: JSON.parse(profile.target_technologies || "[]"),
          leadership: !!profile.leadership,
        }),
      });
      setProfile(await res.json());
      setMsg("Perfil actualizado.");
    });
  }

  return (
    <div className="space-y-4">
      <div className="panel rounded-2xl p-5">
        <h1 className="display text-2xl font-semibold">Perfil del candidato</h1>
        <p className="mt-2 text-sm text-[var(--ink-soft)]">
          Base para scoring, CV ATS y cartas. Completa con tu CV real.
        </p>
        {readOnly ? (
          <p className="mt-2 text-sm text-[var(--warn)]">
            Modo lectura: falta configurar Supabase en Vercel.
          </p>
        ) : null}
        {msg ? <p className="mt-2 text-sm text-[var(--sea-deep)]">{msg}</p> : null}
      </div>

      <div className="panel grid gap-4 rounded-2xl p-5 md:grid-cols-2">
        <Field label="Nombre">
          <input
            className={inputClass}
            value={profile.full_name}
            onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
          />
        </Field>
        <Field label="Email">
          <input
            className={inputClass}
            value={profile.email || ""}
            onChange={(e) => setProfile({ ...profile, email: e.target.value })}
          />
        </Field>
        <Field label="Ubicación">
          <input
            className={inputClass}
            value={profile.location}
            onChange={(e) => setProfile({ ...profile, location: e.target.value })}
          />
        </Field>
        <Field label="Años de experiencia">
          <input
            type="number"
            className={inputClass}
            value={profile.years_experience}
            onChange={(e) =>
              setProfile({ ...profile, years_experience: Number(e.target.value) })
            }
          />
        </Field>
        <Field label="Salario mínimo USD">
          <input
            type="number"
            className={inputClass}
            value={profile.min_salary_usd}
            onChange={(e) =>
              setProfile({ ...profile, min_salary_usd: Number(e.target.value) })
            }
          />
        </Field>
        <Field label="Modalidad preferida">
          <select
            className={inputClass}
            value={profile.preferred_remote}
            onChange={(e) => setProfile({ ...profile, preferred_remote: e.target.value })}
          >
            <option value="remote">Remoto</option>
            <option value="hybrid">Híbrido</option>
            <option value="onsite">Presencial</option>
          </select>
        </Field>
        <Field label="Skills (JSON array)" className="md:col-span-2">
          <textarea
            className={`${inputClass} min-h-24 font-mono text-xs`}
            value={profile.skills}
            onChange={(e) => setProfile({ ...profile, skills: e.target.value })}
          />
        </Field>
        <Field label="Keywords ATS (JSON array)" className="md:col-span-2">
          <textarea
            className={`${inputClass} min-h-20 font-mono text-xs`}
            value={profile.keywords}
            onChange={(e) => setProfile({ ...profile, keywords: e.target.value })}
          />
        </Field>
        <Field label="Resumen" className="md:col-span-2">
          <textarea
            className={`${inputClass} min-h-28`}
            value={profile.summary || ""}
            onChange={(e) => setProfile({ ...profile, summary: e.target.value })}
          />
        </Field>
        <Field label="CV base" className="md:col-span-2">
          <textarea
            className={`${inputClass} min-h-48 font-mono text-xs`}
            value={profile.cv_base || ""}
            onChange={(e) => setProfile({ ...profile, cv_base: e.target.value })}
          />
        </Field>
        <Field label="Notas de estrategia (aprendizaje)" className="md:col-span-2">
          <textarea
            className={`${inputClass} min-h-24`}
            value={profile.strategy_notes || ""}
            onChange={(e) => setProfile({ ...profile, strategy_notes: e.target.value })}
          />
        </Field>
      </div>

      <button
        onClick={save}
        disabled={pending || readOnly}
        className="rounded-xl bg-[var(--ink)] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
      >
        {pending ? "Guardando…" : "Guardar perfil"}
      </button>
    </div>
  );
}

function Field({
  label,
  children,
  className = "",
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={`block space-y-1.5 ${className}`}>
      <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ink-soft)]">
        {label}
      </span>
      {children}
    </label>
  );
}
