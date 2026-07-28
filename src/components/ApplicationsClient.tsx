"use client";

import { useState, useTransition } from "react";

type AppRow = {
  id: number;
  job_id: number;
  company_name: string;
  status: string;
  stage: string | null;
  probability: number;
  observations: string;
  last_interaction: string | null;
  applied_at: string | null;
  job_title?: string;
  job_score?: number;
  job_url?: string;
  rejection_reason?: string | null;
};

const STATUSES = [
  "applied",
  "screening",
  "interview",
  "offer",
  "rejected",
  "accepted",
  "withdrawn",
  "pending_approval",
];

export function ApplicationsClient({ initialApps }: { initialApps: AppRow[] }) {
  const [apps, setApps] = useState(initialApps);
  const [pending, startTransition] = useTransition();
  const [msg, setMsg] = useState("");

  async function load() {
    const res = await fetch("/api/applications");
    setApps(await res.json());
  }

  function updateStatus(id: number, status: string) {
    startTransition(async () => {
      if (status === "rejected") {
        const reason =
          window.prompt("Motivo del rechazo (para aprendizaje):") ||
          "Rechazo sin detalle";
        const res = await fetch("/api/applications", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "mark_rejected",
            applicationId: id,
            reason,
          }),
        });
        const data = await res.json();
        setMsg(
          data.learning
            ? `Aprendizaje: ${data.learning.cause} → ${data.learning.action.action}`
            : "Marcado como rechazo",
        );
      } else if (status === "accepted") {
        const salary = window.prompt("Salario de la oferta (USD, opcional):");
        await fetch("/api/applications", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "accept_offer",
            applicationId: id,
            offerSalary: salary ? Number(salary) : null,
            offerDetails: "Oferta aceptada por el candidato",
          }),
        });
        setMsg("Oferta aceptada. HuntOS detiene la búsqueda activa.");
      } else {
        await fetch("/api/applications", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "update_status",
            applicationId: id,
            status,
            stage: status,
          }),
        });
        setMsg(`Estado actualizado a ${status}`);
      }
      await load();
    });
  }

  return (
    <div className="space-y-4">
      <div className="panel rounded-2xl p-5">
        <h1 className="display text-2xl font-semibold">Pipeline de seguimiento</h1>
        <p className="mt-2 text-sm text-[var(--ink-soft)]">
          Empresa, etapa, probabilidad, última interacción y aprendizaje post-rechazo.
        </p>
        {msg ? <p className="mt-3 text-sm text-[var(--sea-deep)]">{msg}</p> : null}
      </div>

      <div className="panel overflow-hidden rounded-2xl">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-white/70 text-xs uppercase tracking-wide text-[var(--ink-soft)]">
              <tr>
                <th className="px-4 py-3">Empresa / Rol</th>
                <th className="px-4 py-3">Score</th>
                <th className="px-4 py-3">Estado</th>
                <th className="px-4 py-3">Prob.</th>
                <th className="px-4 py-3">Última interacción</th>
                <th className="px-4 py-3">Acción</th>
              </tr>
            </thead>
            <tbody>
              {apps.map((app) => (
                <tr key={app.id} className="border-t border-[var(--line)]/80">
                  <td className="px-4 py-3">
                    <p className="font-semibold">{app.company_name}</p>
                    <p className="text-[var(--ink-soft)]">{app.job_title}</p>
                    {app.observations ? (
                      <p className="mt-1 text-xs text-[var(--ink-soft)]">{app.observations}</p>
                    ) : null}
                  </td>
                  <td className="px-4 py-3 tabular-nums">{app.job_score ?? "—"}</td>
                  <td className="px-4 py-3">{app.status}</td>
                  <td className="px-4 py-3 tabular-nums">
                    {Math.round((app.probability || 0) * 100)}%
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {app.last_interaction || app.applied_at || "—"}
                  </td>
                  <td className="px-4 py-3">
                    <select
                      disabled={pending}
                      className="rounded-md bg-white px-2 py-1 text-xs ring-1 ring-[var(--line)]"
                      value={app.status}
                      onChange={(e) => updateStatus(app.id, e.target.value)}
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
              {!apps.length ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-[var(--ink-soft)]">
                    Sin aplicaciones todavía.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
