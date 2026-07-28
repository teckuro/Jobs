"use client";

import { useState, useTransition } from "react";

type PendingApp = {
  id: number;
  job_id: number;
  company_name: string;
  job_title?: string;
  job_score?: number;
  job_url?: string;
  cv_variant?: string | null;
  cover_letter?: string | null;
  probability?: number;
  observations?: string;
};

export function PendingClient({ initialItems }: { initialItems: PendingApp[] }) {
  const [items, setItems] = useState(initialItems);
  const [selected, setSelected] = useState<PendingApp | null>(initialItems[0] || null);
  const [pending, startTransition] = useTransition();
  const [msg, setMsg] = useState("");

  async function load() {
    const res = await fetch("/api/applications?status=pending_approval");
    const data = (await res.json()) as PendingApp[];
    setItems(data);
    setSelected((prev) => data.find((x) => x.id === prev?.id) || data[0] || null);
  }

  function act(action: "approve" | "reject_pending") {
    if (!selected) return;
    startTransition(async () => {
      const res = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          jobId: selected.job_id,
          reason: action === "reject_pending" ? "Rechazado en revisión humana" : undefined,
        }),
      });
      const data = await res.json();
      setMsg(action === "approve" ? "Aplicación enviada." : "Vacante descartada.");
      if (data.ok) await load();
    });
  }

  return (
    <div className="space-y-4">
      <div className="panel rounded-2xl p-5">
        <h1 className="display text-2xl font-semibold">Cola de aprobación (75–90)</h1>
        <p className="mt-2 text-sm text-[var(--ink-soft)]">
          CV y carta ya generados por oferta. Aprueba para aplicar o descarta.
        </p>
        {msg ? <p className="mt-3 text-sm text-[var(--sea-deep)]">{msg}</p> : null}
      </div>

      <div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
        <section className="panel rounded-2xl p-4">
          <ul className="space-y-2">
            {items.map((item) => (
              <li key={item.id}>
                <button
                  onClick={() => setSelected(item)}
                  className={`w-full rounded-xl p-3 text-left ${
                    selected?.id === item.id ? "bg-white ring-1 ring-[var(--sea)]" : "bg-white/50"
                  }`}
                >
                  <p className="font-semibold">{item.job_title}</p>
                  <p className="text-sm text-[var(--ink-soft)]">
                    {item.company_name} · score {item.job_score}
                  </p>
                </button>
              </li>
            ))}
            {!items.length ? (
              <li className="text-sm text-[var(--ink-soft)]">No hay pendientes.</li>
            ) : null}
          </ul>
        </section>

        <section className="panel rounded-2xl p-5">
          {selected ? (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                <button
                  disabled={pending}
                  onClick={() => act("approve")}
                  className="rounded-lg bg-[var(--sea)] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                >
                  Aprobar y aplicar
                </button>
                <button
                  disabled={pending}
                  onClick={() => act("reject_pending")}
                  className="rounded-lg bg-white px-4 py-2 text-sm font-semibold ring-1 ring-[var(--line)] disabled:opacity-50"
                >
                  Descartar
                </button>
                {selected.job_url ? (
                  <a
                    href={selected.job_url}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-lg bg-[var(--copper)] px-4 py-2 text-sm font-semibold text-white"
                  >
                    Ver oferta
                  </a>
                ) : null}
              </div>
              <div>
                <h2 className="display text-lg font-semibold">Carta de presentación</h2>
                <pre className="mt-2 max-h-56 overflow-auto whitespace-pre-wrap rounded-xl bg-white/80 p-3 text-xs leading-relaxed">
                  {selected.cover_letter}
                </pre>
              </div>
              <div>
                <h2 className="display text-lg font-semibold">CV optimizado ATS</h2>
                <pre className="mt-2 max-h-72 overflow-auto whitespace-pre-wrap rounded-xl bg-white/80 p-3 text-xs leading-relaxed">
                  {selected.cv_variant}
                </pre>
              </div>
            </div>
          ) : (
            <p className="text-sm text-[var(--ink-soft)]">Selecciona un ítem.</p>
          )}
        </section>
      </div>
    </div>
  );
}
