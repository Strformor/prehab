"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useRole } from "@/components/role-context";
import { HARNESS_HEALTH } from "@/lib/harness";
import { ROLES, roleDef, type Role } from "@/lib/roles";
import { cn } from "@/lib/ui";

const NAV = [
  { href: "/app/players", label: "Squad" },
  { href: "/app/queue", label: "Review Queue" },
];

function HealthStrip() {
  return (
    <div className="hidden items-center gap-3 rounded-lg border border-slate/30 px-3 py-1.5 lg:flex">
      {HARNESS_HEALTH.map((h) => (
        <div key={h.key} className="flex items-center gap-1.5">
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{ background: h.dot }}
          />
          <span className="label !text-[10px]">{h.label}</span>
          <span className="font-mono text-xs text-offwhite">{h.value}</span>
        </div>
      ))}
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { role, setRole } = useRole();
  const pathname = usePathname();
  const def = roleDef(role);

  return (
    <div className="flex min-h-screen">
      {/* Sidebar */}
      <aside className="flex w-16 flex-col items-center gap-6 border-r bg-surface py-5 sm:w-20">
        <Link
          href="/app/players"
          className="font-display text-2xl font-black text-lime"
          aria-label="prehab home"
        >
          ▰
        </Link>
        <nav className="flex flex-col items-center gap-4">
          {NAV.map((n) => {
            const active = pathname.startsWith(n.href);
            return (
              <Link
                key={n.href}
                href={n.href}
                className={cn(
                  "flex flex-col items-center gap-1 font-mono text-[9px] uppercase tracking-wider",
                  active ? "text-lime" : "text-slate hover:text-offwhite",
                )}
              >
                <span
                  className={cn(
                    "h-1.5 w-1.5 rounded-full",
                    active ? "bg-lime" : "bg-slate/40",
                  )}
                />
                {n.label.split(" ")[0]}
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Main */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-4 border-b bg-surface/60 px-5 py-3">
          <Link href="/app/players" className="font-display text-lg font-bold tracking-wide">
            PREHAB<span className="text-lime">/</span>SHA
          </Link>
          <div className="flex items-center gap-4">
            {role === "system_admin" && <HealthStrip />}
            <div className="flex items-center gap-2">
              <span className="label hidden sm:inline">Viewing as</span>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as Role)}
                className="rounded-lg border border-slate/40 bg-elevation px-2 py-1 font-mono text-xs uppercase tracking-wider text-offwhite outline-none focus:border-lime"
              >
                {ROLES.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label}
                  </option>
                ))}
              </select>
              <span className="hidden font-sans text-xs text-slate md:inline">
                · {def.persona}
              </span>
            </div>
          </div>
        </header>

        <main className="flex-1 px-5 py-6">{children}</main>

        <footer className="border-t px-5 py-3">
          <span className="label">
            InjuryShield AI · Staff console · Demo data
          </span>
        </footer>
      </div>
    </div>
  );
}
