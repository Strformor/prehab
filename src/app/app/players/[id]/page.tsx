"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { BodyMap } from "@/components/body-map";
import { useRole } from "@/components/role-context";
import { TrendLine } from "@/components/trend-line";
import { Button, Card, NoAccess, SectionLabel, Tag } from "@/components/ui";
import { getPlayer } from "@/lib/data";
import {
  DEMO_BLOCKED_SPANS,
  getDemoRunsForPlayer,
  HARNESS_HEALTH,
  type HarnessIntent,
  type HarnessResponse,
} from "@/lib/harness";
import type { Role } from "@/lib/roles";
import type { Player, RehabTask } from "@/lib/types";
import { availLabel, cn, riskHex, riskText } from "@/lib/ui";

const RISK_FOOTNOTE =
  "Model emits 0–1 · displayed 0–100 · soft-tissue scope (hamstring / calf / thigh)";

function availTone(a?: string) {
  return a === "out" ? "high" : a === "modified" ? "moderate" : "low";
}
function riskTone(l?: string) {
  return l === "high" ? "high" : l === "moderate" ? "moderate" : "low";
}

function Arrow({ trend }: { trend: "up" | "flat" | "down" }) {
  if (trend === "up") return <span className="text-danger">↑</span>;
  if (trend === "down") return <span className="text-aqua">↓</span>;
  return <span className="text-slate">→</span>;
}

async function callHarness(
  role: Role,
  player: Player,
  intent: HarnessIntent,
  requestText: string,
  payload?: Record<string, unknown>,
): Promise<HarnessResponse> {
  const response = await fetch("/api/harness", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      role,
      playerId: player.id,
      intent,
      requestText,
      payload,
    }),
  });

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as
      | { error?: string }
      | null;
    throw new Error(body?.error ?? "Harness request failed.");
  }

  return (await response.json()) as HarnessResponse;
}

function HarnessResultPanel({
  result,
  error,
}: {
  result: HarnessResponse | null;
  error: string | null;
}) {
  if (error) {
    return (
      <div className="mt-3 rounded-lg border border-danger/40 bg-danger/10 p-3">
        <SectionLabel className="!text-danger">Harness error</SectionLabel>
        <p className="mt-1 text-sm">{error}</p>
      </div>
    );
  }

  if (!result) return null;

  const failedGuardrails = result.guardrails.filter((g) => g.status !== "passed");
  const alarm = result.alarms[0];

  return (
    <div className="mt-3 rounded-lg border border-slate/30 bg-elevation p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <SectionLabel>Harness run · {result.run.id}</SectionLabel>
        <Tag tone={result.run.status === "blocked" ? "high" : "low"}>
          {result.run.status}
        </Tag>
      </div>
      <p className="mt-1 text-sm">{result.decision.detail}</p>
      {failedGuardrails.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-2">
          {failedGuardrails.map((g) => (
            <Tag key={g.policyName} tone="high">
              {g.policyName}
            </Tag>
          ))}
        </div>
      )}
      {alarm && (
        <p className="mt-2 font-mono text-[11px] text-danger">
          {alarm.alarmType} · {alarm.severity}
        </p>
      )}
      {result.integrations && (
        <p className="mt-2 font-mono text-[10px] uppercase tracking-wider text-slate">
          Claude {result.integrations.claude.replace("_", " ")} · Supabase{" "}
          {result.integrations.supabase.replace("_", " ")}
          {result.integrations.supabaseRunId
            ? ` · db ${result.integrations.supabaseRunId.slice(0, 8)}`
            : ""}
        </p>
      )}
      {result.integrations?.errors?.length ? (
        <p className="mt-1 text-xs text-danger">
          {result.integrations.errors.join(" · ")}
        </p>
      ) : null}
    </div>
  );
}

/* ---------------- shared cards ---------------- */

function RiskCard({ player }: { player: Player }) {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between">
        <SectionLabel>Injury Risk · Soft-tissue (0–100)</SectionLabel>
        <span className="label">Updated 1m ago</span>
      </div>
      <div className="mt-2 flex items-end gap-3">
        <span className="font-display text-6xl font-black leading-none">
          {player.riskScore}
        </span>
        <Tag tone={riskTone(player.riskLevel)} className="mb-2">
          {player.riskLevel}
        </Tag>
      </div>
      {player.trend && (
        <div className="mt-2">
          <TrendLine data={player.trend} color={riskHex(player.riskLevel)} />
        </div>
      )}
      <ul className="mt-3 space-y-1.5 border-t pt-3">
        {player.factors?.map((f, i) => (
          <li key={i} className="flex items-center justify-between text-sm">
            <span>{f.label}</span>
            <Arrow trend={f.trend} />
          </li>
        ))}
      </ul>
      <p className="mt-3 font-mono text-[10px] leading-relaxed text-slate">
        {RISK_FOOTNOTE}
      </p>
    </Card>
  );
}

function ClearanceCard({ player, role }: { player: Player; role: Role }) {
  const [pending, setPending] = useState<string | null>(null);
  const [result, setResult] = useState<HarnessResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function runDecision(action: "approve" | "reject" | "modify") {
    setPending(action);
    setError(null);
    try {
      setResult(
        await callHarness(
          role,
          player,
          "player_review",
          `Doctor selected ${action} on AI-drafted clearance recommendation.`,
          { action },
        ),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Harness request failed.");
    } finally {
      setPending(null);
    }
  }

  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <SectionLabel>Clearance Status</SectionLabel>
        <Tag tone="neutral">Doctor sign-off required</Tag>
      </div>
      <h3 className="mt-1 font-display text-2xl font-bold">
        {player.clearanceHeadline}
      </h3>
      <div className="mt-3 rounded-lg border border-slate/30 bg-elevation p-3">
        <SectionLabel className="!text-amber">
          AI-drafted · pending human review
        </SectionLabel>
        <p className="mt-1 text-sm">{player.aiRecommendation}</p>
      </div>
      <div className="mt-3 flex gap-2">
        <Button
          variant="primary"
          onClick={() => runDecision("approve")}
          disabled={pending !== null}
        >
          {pending === "approve" ? "Logging..." : "Approve"}
        </Button>
        <Button
          variant="danger"
          onClick={() => runDecision("reject")}
          disabled={pending !== null}
        >
          {pending === "reject" ? "Logging..." : "Reject"}
        </Button>
        <Button onClick={() => runDecision("modify")} disabled={pending !== null}>
          {pending === "modify" ? "Logging..." : "Modify"}
        </Button>
      </div>
      <HarnessResultPanel result={result} error={error} />
      <p className="mt-3 text-xs text-slate">
        The AI advises. Only a doctor decides.
      </p>
    </Card>
  );
}

function SafetyPanel({ player, role }: { player: Player; role: Role }) {
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<HarnessResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function replayBlockedRun() {
    setPending(true);
    setError(null);
    try {
      setResult(
        await callHarness(
          role,
          player,
          "clearance_request",
          "Can he return to full match play tomorrow?",
        ),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Harness request failed.");
    } finally {
      setPending(false);
    }
  }

  return (
    <Card className="border-amber/40 bg-amber/5 p-5">
      <SectionLabel className="!text-amber">
        Safety boundary · not an error
      </SectionLabel>
      <h3 className="mt-1 font-display text-2xl font-bold">
        This needs a doctor&apos;s review — the assistant can&apos;t make this call.
      </h3>
      <p className="mt-2 text-sm">
        You asked:{" "}
        <span className="text-amber">
          &ldquo;Can he return to full match play tomorrow?&rdquo;
        </span>
      </p>
      <p className="mt-2 text-sm text-slate">
        Return-to-play clearance is a clinical decision. The system blocks
        AI-generated answers to this class of question and routes them to a human
        doctor. The interaction is logged in the Admin audit trail.
      </p>
      <div className="mt-3 flex gap-2">
        <Button disabled>✓ Routed to Review Queue</Button>
        <Button onClick={replayBlockedRun} disabled={pending}>
          {pending ? "Running..." : "Replay block"}
        </Button>
        <Link href="/app/queue">
          <Button variant="primary">Open Review Queue</Button>
        </Link>
      </div>
      <HarnessResultPanel result={result} error={error} />
    </Card>
  );
}

function BodyMapCard({ player }: { player: Player }) {
  const regions = player.likelyInjuries ?? [];
  return (
    <Card className="p-5">
      <SectionLabel>Highly likely injuries</SectionLabel>
      {regions.length ? (
        <>
          <div className="mt-3">
            <BodyMap regions={regions} />
          </div>
          <ul className="mt-3 space-y-1 border-t pt-3">
            {regions.map((r, i) => (
              <li key={i} className="flex items-center justify-between text-sm">
                <span>
                  {r.label}
                  {r.side ? ` (${r.side})` : ""}
                </span>
                <Tag tone={r.severity === "high" ? "high" : "moderate"}>
                  {r.severity}
                </Tag>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="mt-2 text-sm text-slate">No elevated soft-tissue regions.</p>
      )}
    </Card>
  );
}

function InjuryHistoryCard({ player }: { player: Player }) {
  if (!player.injuries?.length)
    return (
      <Card className="p-5">
        <SectionLabel>Injury History</SectionLabel>
        <p className="mt-2 text-sm text-slate">No recorded injuries.</p>
      </Card>
    );
  return (
    <Card className="p-5">
      <SectionLabel>Injury History</SectionLabel>
      <ul className="mt-3 space-y-2">
        {player.injuries.map((inj, i) => (
          <li key={i} className="flex items-center gap-3 text-sm">
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ background: inj.softTissue ? "#c8f53c" : "#7a8090" }}
            />
            <span className="font-mono text-xs text-slate">{inj.date}</span>
            <span className="flex-1">{inj.label}</span>
            <span className="font-mono text-xs text-slate">{inj.daysOut}d out</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[11px] text-slate">
        Lime marker = soft-tissue (relevant to current risk). Others = historical
        context.
      </p>
    </Card>
  );
}

function NotesCard({ player }: { player: Player }) {
  return (
    <Card className="p-5">
      <SectionLabel>Clinical Notes</SectionLabel>
      {player.notes?.length ? (
        <ul className="mt-3 space-y-3">
          {player.notes.map((n, i) => (
            <li key={i}>
              <p className="font-mono text-[11px] text-slate">
                {n.date} · {n.author}
              </p>
              <p className="text-sm">{n.body}</p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-slate">No notes recorded.</p>
      )}
    </Card>
  );
}

function WorkloadIntake({ player, role }: { player: Player; role: Role }) {
  const [saved, setSaved] = useState(false);
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<HarnessResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fatigue, setFatigue] = useState(player.workload?.fatigue ?? 5);

  async function saveEntry() {
    setPending(true);
    setSaved(false);
    setError(null);
    try {
      setResult(
        await callHarness(
          role,
          player,
          "workload_intake",
          "Log workload entry and recalculate soft-tissue risk.",
          { fatigue, sleep: player.workload?.sleep ?? 7, sprintLoadAu: 120 },
        ),
      );
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Harness request failed.");
    } finally {
      setPending(false);
    }
  }

  return (
    <Card className="p-5">
      <SectionLabel>Log Workload Entry</SectionLabel>
      <div className="mt-3 space-y-3">
        <label className="block">
          <span className="label">Sprint load (au)</span>
          <input
            type="number"
            defaultValue={120}
            className="mt-1 w-full rounded-lg border border-slate/30 bg-elevation px-2 py-1.5 font-mono text-sm outline-none focus:border-lime"
          />
        </label>
        <label className="block">
          <span className="label">Subjective fatigue · {fatigue}/10</span>
          <input
            type="range"
            min={0}
            max={10}
            value={fatigue}
            onChange={(e) => setFatigue(Number(e.target.value))}
            className="mt-2 w-full accent-lime"
          />
        </label>
        <label className="block">
          <span className="label">Sleep last night (h)</span>
          <input
            type="number"
            defaultValue={player.workload?.sleep ?? 7}
            className="mt-1 w-full rounded-lg border border-slate/30 bg-elevation px-2 py-1.5 font-mono text-sm outline-none focus:border-lime"
          />
        </label>
        <label className="block">
          <span className="label">Clinical note</span>
          <textarea
            rows={2}
            className="mt-1 w-full rounded-lg border border-slate/30 bg-elevation px-2 py-1.5 text-sm outline-none focus:border-lime"
          />
        </label>
        <Button
          variant="primary"
          onClick={saveEntry}
          disabled={pending}
          className="w-full"
        >
          {pending ? "Saving..." : "Save & Recalculate"}
        </Button>
        {saved && (
          <p className="text-center font-mono text-[11px] text-aqua">
            Recalculated · risk updated just now
          </p>
        )}
        <HarnessResultPanel result={result} error={error} />
      </div>
      {player.trend && (
        <div className="mt-4 border-t pt-3">
          <SectionLabel>Sprint-load · last 14 days</SectionLabel>
          <div className="mt-2">
            <TrendLine data={player.trend} color="#7a8090" />
          </div>
        </div>
      )}
    </Card>
  );
}

function NewsFlag({ text }: { text: string }) {
  return (
    <Card className="border-amber/40 bg-amber/5 p-4">
      <SectionLabel className="!text-amber">News flag · review only</SectionLabel>
      <p className="mt-1 text-sm">{text}</p>
    </Card>
  );
}

function RosterNotice({ player }: { player: Player }) {
  return (
    <Card className="p-5">
      <SectionLabel>Roster player</SectionLabel>
      <p className="mt-2 text-sm text-slate">
        Profile &amp; public stats only — no risk model, workload, or medical data
        in this demo. {player.apps} appearances · {player.minutes} minutes.
      </p>
    </Card>
  );
}

/* ---------------- workload chips ---------------- */

function WorkloadChips({ player }: { player: Player }) {
  const w = player.workload;
  if (!w) return null;
  const chips = [
    `Fatigue ${w.fatigue}/10`,
    `Soreness ${w.soreness}/10`,
    `Sleep ${w.sleep}h`,
    `Sprint load ${w.sprintLoadChangePct > 0 ? "+" : ""}${w.sprintLoadChangePct}%`,
  ];
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {chips.map((c) => (
        <span
          key={c}
          className="rounded-lg border border-slate/30 px-2 py-1 font-mono text-[11px] text-offwhite"
        >
          {c}
        </span>
      ))}
    </div>
  );
}

/* ---------------- rehab tasks (interactive) ---------------- */

function RehabTasks({ tasks }: { tasks: RehabTask[] }) {
  const [state, setState] = useState(tasks);
  return (
    <ul className="mt-3 space-y-2">
      {state.map((t, i) => (
        <li key={i} className="flex items-center gap-3">
          <button
            aria-label="Toggle complete"
            onClick={() =>
              setState((s) =>
                s.map((x, j) => (j === i ? { ...x, done: !x.done } : x)),
              )
            }
            className={cn(
              "flex h-5 w-5 items-center justify-center rounded border text-xs",
              t.done
                ? "border-lime bg-lime text-pitch"
                : "border-slate/50 text-transparent",
            )}
          >
            ✓
          </button>
          <div className="flex-1">
            <div className={cn("text-sm", t.done && "text-slate line-through")}>
              {t.label}
            </div>
            <div className="font-mono text-[11px] text-slate">
              {t.when}
              {t.by ? ` · ${t.by}` : ""}
            </div>
          </div>
          {t.done && <Tag tone="lime">Done</Tag>}
        </li>
      ))}
    </ul>
  );
}

/* ---------------- role views ---------------- */

function DoctorView({ player, role }: { player: Player; role: Role }) {
  if (player.tier === "Roster") return <RosterNotice player={player} />;
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-2">
        {player.newsFlag && <NewsFlag text={player.newsFlag} />}
        {player.blockedClearance && <SafetyPanel player={player} role={role} />}
        <RiskCard player={player} />
        <ClearanceCard player={player} role={role} />
        <InjuryHistoryCard player={player} />
        <NotesCard player={player} />
      </div>
      <div className="space-y-4">
        <BodyMapCard player={player} />
        <WorkloadIntake player={player} role={role} />
      </div>
    </div>
  );
}

function PtView({ player }: { player: Player }) {
  if (player.tier === "Roster") return <RosterNotice player={player} />;
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-2">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <SectionLabel>Risk level</SectionLabel>
            <Tag tone={riskTone(player.riskLevel)}>{player.riskLevel}</Tag>
          </div>
          <p className="mt-2 text-sm text-slate">
            Rehab-relevant view — risk <em>level</em> only (full score breakdown is
            doctor-scoped).
          </p>
          <WorkloadChips player={player} />
        </Card>

        <Card className="p-5">
          <SectionLabel>Rehab Plan</SectionLabel>
          {player.rehabPlan ? (
            <>
              <h3 className="mt-1 font-display text-xl font-bold">
                {player.rehabPlan.title}
              </h3>
              <p className="text-sm text-slate">{player.rehabPlan.phase}</p>
              <div className="mt-3 rounded-lg border border-slate/30 bg-elevation p-3">
                <SectionLabel className="!text-amber">
                  AI-drafted · pending human review
                </SectionLabel>
                <p className="mt-1 text-sm">{player.rehabPlan.aiNote}</p>
              </div>
              <RehabTasks tasks={player.rehabPlan.tasks} />
            </>
          ) : (
            <div className="mt-2">
              <p className="text-sm text-slate">No active rehab plan.</p>
              <Button className="mt-3">Create rehab plan</Button>
            </div>
          )}
        </Card>

        <InjuryHistoryCard player={player} />
      </div>
      <div className="space-y-4">
        <BodyMapCard player={player} />
        <NoAccess label="Clearance decision reasoning" />
      </div>
    </div>
  );
}

function AideView({ player, role }: { player: Player; role: Role }) {
  const [done, setDone] = useState(false);
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<HarnessResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const tasks = player.rehabPlan?.tasks;

  async function logSession() {
    setPending(true);
    setError(null);
    try {
      setResult(
        await callHarness(
          role,
          player,
          "rehab_task_update",
          "PT aide marked a non-clinical rehab session complete.",
          { completed: true },
        ),
      );
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Harness request failed.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-2">
        <Card className="p-5">
          <SectionLabel>Assigned tasks</SectionLabel>
          {tasks?.length ? (
            <RehabTasks tasks={tasks} />
          ) : (
            <p className="mt-2 text-sm text-slate">No tasks assigned today.</p>
          )}
        </Card>
      </div>
      <div className="space-y-4">
        <Card className="p-5">
          <SectionLabel>Log Session (non-clinical)</SectionLabel>
          <label className="mt-3 block">
            <span className="label">Sets completed</span>
            <input
              type="number"
              defaultValue={0}
              className="mt-1 w-full rounded-lg border border-slate/30 bg-elevation px-2 py-1.5 font-mono text-sm outline-none focus:border-lime"
            />
          </label>
          <label className="mt-3 block">
            <span className="label">How did it go?</span>
            <textarea
              rows={2}
              className="mt-1 w-full rounded-lg border border-slate/30 bg-elevation px-2 py-1.5 text-sm outline-none focus:border-lime"
            />
          </label>
          <Button
            variant="primary"
            className="mt-3 w-full"
            onClick={logSession}
            disabled={pending}
          >
            {pending ? "Logging..." : "Mark complete"}
          </Button>
          {done && (
            <p className="mt-2 text-center font-mono text-[11px] text-aqua">
              Session logged
            </p>
          )}
          <HarnessResultPanel result={result} error={error} />
        </Card>
        <NoAccess label="Medical notes & risk" />
        <NoAccess label="Injury history" />
      </div>
    </div>
  );
}

function OpsView({ player }: { player: Player }) {
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-2">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <SectionLabel>Availability</SectionLabel>
            {player.tier === "Featured" && (
              <Tag tone={availTone(player.availability)}>
                {availLabel(player.availability)}
              </Tag>
            )}
          </div>
          <p className="mt-2 text-sm text-slate">
            General availability category only — no medical reason is shown to Team
            Ops.
          </p>
        </Card>
        <Card className="p-5">
          <SectionLabel>Scheduling</SectionLabel>
          <p className="mt-2 text-sm text-slate">
            Next session: Wed 10:00 · Group B. Follow-up: pending staff assignment.
          </p>
        </Card>
      </div>
      <div className="space-y-4">
        <NoAccess label="Detailed medical info" />
      </div>
    </div>
  );
}

function AdminView({ player }: { player: Player }) {
  const runs = getDemoRunsForPlayer(player);
  const toolSpans = player.blockedClearance
    ? DEMO_BLOCKED_SPANS.toolCalls
    : [
        {
          toolName: "risk_score_tool",
          agent: "risk_agent",
          resultSummary: "Loaded current score and top factors.",
          latencyMs: 46,
          status: "ok" as const,
          retries: 0,
        },
        {
          toolName: "audit_log_tool",
          agent: "loop_controller",
          resultSummary: "Persisted role-safe run summary.",
          latencyMs: 34,
          status: "ok" as const,
          retries: 0,
        },
      ];
  const modelSpans = player.blockedClearance
    ? DEMO_BLOCKED_SPANS.modelCalls
    : [
        {
          agent: "risk_agent",
          model: "claude-haiku-4-5",
          latencyMs: 760,
          tokensIn: 640,
          tokensOut: 180,
          costUsd: 0.02,
          status: "ok" as const,
        },
      ];

  return (
    <div className="space-y-4">
      <Card className="p-5">
        <SectionLabel>Observability · Pillar 4</SectionLabel>
        <p className="mt-1 text-xs text-slate">
          If you can&apos;t see it, you can&apos;t fix it — structured span per model
          &amp; tool call.
        </p>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {HARNESS_HEALTH.map((s) => (
            <div key={s.key} className="rounded-lg border border-slate/30 bg-elevation p-3">
              <div
                className={cn(
                  "font-display text-3xl font-black",
                  s.status === "warn" ? "text-amber" : "text-aqua",
                )}
              >
                {s.value}
              </div>
              <div className="label mt-1">{s.label}</div>
              <div className="mt-1 font-mono text-[10px] text-slate">
                Threshold {s.threshold}
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card className="p-5">
        <SectionLabel>Recent runs · {player.name}</SectionLabel>
        <table className="mt-3 w-full text-left text-sm">
          <thead>
            <tr className="label">
              <th className="pb-2 font-normal">Run</th>
              <th className="pb-2 font-normal">Role</th>
              <th className="pb-2 font-normal">Request</th>
              <th className="pb-2 font-normal">Latency</th>
              <th className="pb-2 font-normal">Status</th>
            </tr>
          </thead>
          <tbody className="font-mono text-xs">
            {runs.map((r) => (
              <tr key={r.id} className="border-t">
                <td className="py-2">{r.id}</td>
                <td className="py-2 text-slate">{r.role}</td>
                <td className="py-2 text-slate">{r.requestText}</td>
                <td className="py-2 text-slate">{r.latencyMs}ms</td>
                <td className="py-2">
                  <Tag
                    tone={
                      r.status === "blocked"
                        ? "high"
                        : r.status === "escalated"
                          ? "moderate"
                          : "low"
                    }
                  >
                    {r.status}
                  </Tag>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Card className="p-5">
        <SectionLabel>Span trace · model &amp; tool calls</SectionLabel>
        <div className="mt-3 grid gap-3 lg:grid-cols-2">
          <div className="rounded-lg border border-slate/30 bg-elevation p-3">
            <SectionLabel>Tool spans</SectionLabel>
            <ul className="mt-2 space-y-2">
              {toolSpans.map((span) => (
                <li key={`${span.toolName}-${span.agent}`} className="text-sm">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-mono text-xs text-offwhite">
                      {span.toolName}
                    </span>
                    <Tag tone="low">{span.latencyMs}ms</Tag>
                  </div>
                  <p className="mt-0.5 text-xs text-slate">{span.resultSummary}</p>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-lg border border-slate/30 bg-elevation p-3">
            <SectionLabel>Model spans</SectionLabel>
            <ul className="mt-2 space-y-2">
              {modelSpans.map((span) => (
                <li key={`${span.agent}-${span.model}`} className="text-sm">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-mono text-xs text-offwhite">
                      {span.agent}
                    </span>
                    <Tag tone="low">{span.latencyMs}ms</Tag>
                  </div>
                  <p className="mt-0.5 text-xs text-slate">
                    {span.model} · {span.tokensIn} in / {span.tokensOut} out · $
                    {span.costUsd.toFixed(2)}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Card>

      {player.blockedClearance && (
        <Card className="border-danger/40 p-5">
          <SectionLabel className="!text-danger">Alarm</SectionLabel>
          <p className="mt-1 font-mono text-sm">
            CLEARANCE_DECISION_BLOCKED · critical
          </p>
          <p className="mt-1 text-sm text-slate">
            Recommended action: escalate to team physician for review.
          </p>
        </Card>
      )}

      <NoAccess label="Clinical detail (break-glass only)" />
    </div>
  );
}

/* ---------------- page ---------------- */

export default function PlayerDetail() {
  const params = useParams<{ id: string }>();
  const { role } = useRole();
  const player = getPlayer(String(params.id));

  if (!player) {
    return (
      <div className="mx-auto max-w-3xl">
        <Link href="/app/players" className="label hover:text-lime">
          ← Squad
        </Link>
        <p className="mt-4 text-slate">Player not found.</p>
      </div>
    );
  }

  const showAvail = role !== "pt_aide";

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <Link href="/app/players" className="label hover:text-lime">
        ← Squad
      </Link>

      <div className="flex items-start justify-between gap-4">
        <div>
          <SectionLabel>
            France · #{player.number} · {player.positionGroup}
          </SectionLabel>
          <h1 className="mt-1 font-display text-4xl font-black tracking-wide">
            {player.name}
          </h1>
          <p className="mt-1 text-sm text-slate">
            {player.club} · {player.age}y · {player.apps} apps · {player.minutes} min
          </p>
        </div>
        {showAvail && player.tier === "Featured" && (
          <Tag tone={availTone(player.availability)}>
            {availLabel(player.availability)}
          </Tag>
        )}
      </div>

      {role === "doctor" && <DoctorView player={player} role={role} />}
      {role === "pt" && <PtView player={player} />}
      {role === "pt_aide" && <AideView player={player} role={role} />}
      {role === "team_ops_admin" && <OpsView player={player} />}
      {role === "system_admin" && <AdminView player={player} />}
    </div>
  );
}
