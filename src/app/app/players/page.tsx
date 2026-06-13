"use client";

import Link from "next/link";
import { useRole } from "@/components/role-context";
import { Card, SectionLabel, Tag } from "@/components/ui";
import { PLAYERS } from "@/lib/data";
import { roleDef } from "@/lib/roles";
import type { Availability, Player, RiskLevel } from "@/lib/types";
import { availLabel, cn, riskText } from "@/lib/ui";

function availTone(a?: Availability) {
  return a === "out" ? "high" : a === "modified" ? "moderate" : "low";
}
function riskTone(l?: RiskLevel) {
  return l === "high" ? "high" : l === "moderate" ? "moderate" : "low";
}

function Meta({ p, role }: { p: Player; role: string }) {
  if (p.tier === "Roster") {
    return (
      <span className="label">
        {p.apps} apps · {p.minutes} min
      </span>
    );
  }
  if (role === "doctor" || role === "pt" || role === "system_admin") {
    return (
      <span className={cn("font-mono text-xs uppercase tracking-wider", riskText(p.riskLevel))}>
        Risk · {p.riskLevel} · {p.riskScore}
      </span>
    );
  }
  if (role === "team_ops_admin") {
    return <span className="label">Availability · {availLabel(p.availability)}</span>;
  }
  return <span className="label">{p.position}</span>; // pt_aide
}

export default function SquadPage() {
  const { role } = useRole();
  const def = roleDef(role);
  const showAvail = role !== "pt_aide";
  const featured = PLAYERS.filter((p) => p.tier === "Featured");
  const roster = PLAYERS.filter((p) => p.tier === "Roster");

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6 flex items-end justify-between">
        <div>
          <SectionLabel>
            {def.persona} · {def.label}
          </SectionLabel>
          <h1 className="mt-1 font-display text-4xl font-black tracking-wide">
            France Squad
          </h1>
          <p className="mt-1 text-sm text-slate">
            {PLAYERS.length} players · {featured.length} with full demo data ·{" "}
            {roster.length} roster only
          </p>
        </div>
        <Tag tone="lime">Demo data</Tag>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {[...featured, ...roster].map((p) => (
          <Link key={p.id} href={`/app/players/${p.id}`} className="group">
            <Card className="p-4 transition hover:-translate-y-0.5 hover:border-slate/50">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="label">
                    #{p.number} · {p.positionGroup}
                  </p>
                  <h3 className="truncate font-display text-xl font-bold">
                    {p.name}
                  </h3>
                  <p className="truncate text-sm text-slate">{p.club}</p>
                </div>
                {p.tier === "Roster" ? (
                  <Tag tone="neutral">Roster</Tag>
                ) : showAvail ? (
                  <Tag tone={availTone(p.availability)}>
                    {availLabel(p.availability)}
                  </Tag>
                ) : null}
              </div>
              <div className="mt-3 flex items-center justify-between border-t pt-2">
                <Meta p={p} role={role} />
                <span className="label transition group-hover:text-lime">
                  Open →
                </span>
              </div>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
