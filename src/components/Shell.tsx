"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/", label: "Dashboard" },
  { href: "/jobs", label: "Vacantes" },
  { href: "/pending", label: "Aprobaciones" },
  { href: "/applications", label: "Pipeline" },
  { href: "/profile", label: "Perfil" },
];

export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-7xl flex-col px-4 pb-16 pt-6 sm:px-6 lg:px-8">
      <header className="anim-sweep mb-8 flex flex-col gap-5 border-b border-[var(--line)] pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-1 text-xs font-semibold uppercase tracking-[0.22em] text-[var(--sea)]">
            Autonomous system
          </p>
          <Link href="/" className="display text-4xl font-semibold text-[var(--ink)] sm:text-5xl">
            Hunt<span className="text-[var(--copper)]">OS</span>
          </Link>
          <p className="mt-2 max-w-xl text-sm text-[var(--ink-soft)]">
            Busca, puntúa, optimiza CV y aplica sin detenerse hasta una oferta aceptada.
          </p>
        </div>
        <nav className="flex flex-wrap gap-2">
          {NAV.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "rounded-md px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-[var(--ink)] text-[var(--paper)]"
                    : "text-[var(--ink-soft)] hover:bg-white/70 hover:text-[var(--ink)]",
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </header>
      <main className="flex-1">{children}</main>
    </div>
  );
}
